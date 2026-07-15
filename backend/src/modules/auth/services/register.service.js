// backend/src/modules/auth/services/register.service.js
const bcrypt = require("bcrypt");
const User = require("../models/User");
const PendingRegistration = require("../models/PendingRegistration");
const Profile = require("../../users/models/Profile");
const validatePassword = require("../../../shared/utils/passwordValidator");
const { syncUserIntelligence } = require("../../../engines/user-sync/syncUserIntelligence");
const { notify } = require("../../notification/listeners/notification.listener");
const { NOTIFICATION_EVENTS } = require("../../notification/constants/notification.constants");
const { createOtp, verifyOtpCode } = require("../../notification/services/otp.service");
const { sendOtpEmail } = require("../../notification/services/email.service");
const { OTP_PURPOSE } = require("../../otp/models/Otp");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");

const PUBLIC_REGISTRATION_ROLES = ["student", "faculty", "alumni"];
const PENDING_REGISTRATION_TTL_MS = 15 * 60 * 1000;

const initialAccountStatusForRole = (role) => (role === "student" ? "active" : "pending");

const normalizeRegistrationPayload = (payload) => {
  const { role, username, email, password, identityId, fullName } = payload;

  if (!role || !username || !email || !password || !fullName) {
    throw ApiError.badRequest("Required registration fields missing");
  }
  if (!PUBLIC_REGISTRATION_ROLES.includes(role)) {
    throw ApiError.badRequest("Invalid role for public registration");
  }

  try {
    validatePassword(password);
  } catch (error) {
    throw ApiError.badRequest(error.message);
  }

  const normalized = {
    role,
    username: username.trim().toLowerCase(),
    searchUsername: username.trim().toLowerCase(),
    email: email.trim().toLowerCase(),
    identityId: identityId ? identityId.trim().toUpperCase() : null,
    fullName: fullName.trim(),
    password
  };

  if (!normalized.fullName) {
    throw ApiError.badRequest("Full name cannot be empty");
  }

  return normalized;
};

const assertNoRegisteredUserConflict = async ({ username, email, identityId }) => {
  const existingUser = await User.findOne({
    $or: [
      { username },
      { email },
      ...(identityId ? [{ identityId }] : [])
    ]
  });

  if (!existingUser) return;

  if (existingUser.username === username) {
    throw ApiError.conflict("Username already exists");
  }
  if (existingUser.email === email) {
    throw ApiError.conflict("Email already exists");
  }
  if (identityId && existingUser.identityId === identityId) {
    throw ApiError.conflict("Identity ID already exists");
  }
};

const assertNoPendingConflict = async ({ username, email, identityId }) => {
  const pending = await PendingRegistration.findOne({
    $or: [
      { username },
      { email },
      ...(identityId ? [{ identityId }] : [])
    ],
    expiresAt: { $gt: new Date() }
  });

  if (!pending || pending.email === email) return;

  if (pending.username === username) {
    throw ApiError.conflict("Username verification is already pending");
  }
  if (identityId && pending.identityId === identityId) {
    throw ApiError.conflict("Identity ID verification is already pending");
  }
};

const sendRegistrationOtp = async (email) => {
  const { otp, expiresInMinutes } = await createOtp({
    email,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION
  });

  await sendOtpEmail({
    to: email,
    otp,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    expiryMinutes: expiresInMinutes
  });

  return { expiresInMinutes };
};

const createUserFromPendingRegistration = async (pending) => {
  const user = new User({
    role: pending.role,
    username: pending.username,
    searchUsername: pending.searchUsername,
    email: pending.email,
    identityId: pending.identityId,
    passwordHash: pending.passwordHash,
    passwordChangedAt: new Date(),
    emailVerified: true,
    accountStatus: initialAccountStatusForRole(pending.role)
  });

  await user.save();

  try {
    const profile = await Profile.create({
      userId: user._id,
      role: user.role,
      fullName: pending.fullName,
      profileCompletion: 0,
      recommendationEnabled: false,
      visibility: "public",
      profileStatus: "active"
    });

    await User.updateOne(
      { _id: user._id },
      { $set: { profileCreated: true, profileId: profile._id } }
    );

    user.profileCreated = true;
    user.profileId = profile._id;

    await PendingRegistration.deleteOne({ _id: pending._id });

    syncUserIntelligence(user._id.toString()).catch((syncError) =>
      logger.error("syncUserIntelligence failed after registration", syncError)
    );

    notify(NOTIFICATION_EVENTS.USER_REGISTERED, {
      userId: user._id,
      data: { name: pending.fullName },
      meta: { role: user.role }
    }).catch((err) =>
      logger.error("USER_REGISTERED notify failed post-registration", err)
    );

    return { user, profile };
  } catch (error) {
    await User.findByIdAndDelete(user._id).catch(() => {});
    throw error;
  }
};

const registerUser = async (payload) => {
  const normalized = normalizeRegistrationPayload(payload);

  await assertNoRegisteredUserConflict(normalized);
  await assertNoPendingConflict(normalized);

  const passwordHash = await bcrypt.hash(normalized.password, 12);

  await PendingRegistration.findOneAndUpdate(
    { email: normalized.email },
    {
      $set: {
        role: normalized.role,
        username: normalized.username,
        searchUsername: normalized.searchUsername,
        email: normalized.email,
        identityId: normalized.identityId,
        fullName: normalized.fullName,
        passwordHash,
        expiresAt: new Date(Date.now() + PENDING_REGISTRATION_TTL_MS)
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  try {
    const { expiresInMinutes } = await sendRegistrationOtp(normalized.email);

    return {
      success: true,
      message: "Verification code sent. Please verify your email to create your account.",
      data: {
        email: normalized.email,
        username: normalized.username,
        role: normalized.role,
        requiresEmailVerification: true,
        expiresInMinutes
      }
    };
  } catch (error) {
    await PendingRegistration.deleteOne({ email: normalized.email }).catch(() => {});
    throw error;
  }
};

const verifyRegistrationOtp = async ({ identifier, otp }) => {
  if (!identifier || !otp) {
    throw ApiError.badRequest("Identifier and OTP are required");
  }

  const normalizedIdentifier = identifier.trim().toLowerCase();
  const pending = await PendingRegistration.findOne({
    $or: [
      { email: normalizedIdentifier },
      { username: normalizedIdentifier }
    ]
  });

  if (!pending || pending.expiresAt < new Date()) {
    if (pending) await PendingRegistration.deleteOne({ _id: pending._id });
    throw ApiError.badRequest("Registration request expired. Please register again.");
  }

  await verifyOtpCode({
    email: pending.email,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    otp
  });

  await assertNoRegisteredUserConflict({
    username: pending.username,
    email: pending.email,
    identityId: pending.identityId
  });

  const { user, profile } = await createUserFromPendingRegistration(pending);

  logger.info("User registered after email verification", {
    module: "Auth",
    userId: user._id
  });

  return {
    success: true,
    message: "Email verified and account created successfully",
    data: {
      userId: user._id,
      profileId: profile._id,
      role: user.role,
      username: user.username,
      email: user.email,
      identityId: user.identityId,
      accountStatus: user.accountStatus,
      emailVerified: user.emailVerified,
      profileCreated: user.profileCreated,
      profileCompletion: profile.profileCompletion,
      recommendationEnabled: profile.recommendationEnabled
    }
  };
};

const resendRegistrationOtp = async ({ identifier }) => {
  if (!identifier) {
    throw ApiError.badRequest("Email or username is required");
  }

  const normalizedIdentifier = identifier.trim().toLowerCase();
  const pending = await PendingRegistration.findOne({
    $or: [
      { email: normalizedIdentifier },
      { username: normalizedIdentifier }
    ],
    expiresAt: { $gt: new Date() }
  });

  if (!pending) {
    throw ApiError.badRequest("Registration request expired. Please register again.");
  }

  const { expiresInMinutes } = await sendRegistrationOtp(pending.email);

  return {
    success: true,
    message: "Verification code resent.",
    data: {
      email: pending.email,
      username: pending.username,
      requiresEmailVerification: true,
      expiresInMinutes
    }
  };
};

module.exports = {
  registerUser,
  verifyRegistrationOtp,
  resendRegistrationOtp
};
