// backend/src/modules/auth/services/verifyEmail.service.js
//
// PHASE 2 — Email verification. Mirrors the Phase 1 forgot-password
// shape (request/verify split, same anti-enumeration generic response,
// same otp.service.js + email.service.js reuse via OTP_PURPOSE.EMAIL_VERIFICATION)
// but with one key difference: there is no third "reset token" step here.
// Verifying the OTP directly flips user.emailVerified = true — there's
// no sensitive follow-up action (like setting a new password) that
// needs a separate short-lived token the way forgot-password does.
//
// WHY THIS DOESN'T BLOCK LOGIN: register.service.js already fires the
// verification OTP as a best-effort side-effect at signup (wrapped in
// try/catch there — a failed email send must never fail account
// creation). auth.middleware.js does NOT gate login/protected routes on
// emailVerified — it only decodes emailVerified onto req.user so
// individual routes can opt in via requireVerifiedEmail. This is a
// deliberate choice: retroactively locking out every pre-existing user
// (all of whom have emailVerified:false, since the field didn't exist
// before Phase 2) would be a hard, disruptive cutover. Routes that
// truly need a verified email (e.g. posting a job) can add
// requireVerifiedEmail to their chain later.

const User = require("../models/User");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");
const { createOtp, verifyOtpCode } = require("../../notification/services/otp.service");
const { sendOtpEmail } = require("../../notification/services/email.service");
const { OTP_PURPOSE } = require("../../otp/models/Otp");
const { notify } = require("../../notification/listeners/notification.listener");
const { NOTIFICATION_EVENTS } = require("../../notification/constants/notification.constants");

const GENERIC_RESEND_RESPONSE = {
  success: true,
  message: "If your account is eligible, a verification code has been sent to your email.",
  data: null
};

/**
 * Shared by both register.service.js (auto-send at signup) and
 * resendVerificationOtp (explicit "resend" button). Kept here, not in
 * register.service.js, so both call sites share identical cooldown/
 * daily-cap behavior instead of two copies drifting apart.
 */
const sendVerificationOtp = async (user) => {
  const { otp, expiresInMinutes } = await createOtp({
    email: user.email,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION
  });

  await sendOtpEmail({
    to: user.email,
    otp,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    expiryMinutes: expiresInMinutes
  });
};

/**
 * Explicit resend endpoint — same anti-enumeration shape as
 * forgotPasswordRequest.service.js: always the same generic response,
 * regardless of whether the identifier matched, was already verified,
 * or is ineligible. The only way this DOESN'T behave generically is the
 * OTP cooldown/daily-cap errors from otp.service.js, which are allowed
 * to propagate — same justification as Phase 1 (see that file's comment).
 */
const resendVerificationOtp = async ({ identifier }) => {
  if (!identifier) {
    throw ApiError.badRequest("Email or username is required");
  }

  const user = await User.findByIdentifier(identifier);

  if (!user || user.isDeleted || user.emailVerified) {
    logger.info("Resend-verification requested for ineligible identifier", { module: "Auth" });
    return GENERIC_RESEND_RESPONSE;
  }

  await sendVerificationOtp(user);

  logger.info("Email verification OTP resent", { module: "Auth", userId: user._id });

  return GENERIC_RESEND_RESPONSE;
};

/**
 * Verifies the OTP and flips emailVerified. Throws specific, safe
 * messages (expired / too many attempts / mismatch) the same way
 * forgotPasswordVerify.service.js does — by this point the caller
 * already proved they received the email, so there's no enumeration
 * value left to protect by staying generic.
 */
const verifyEmailOtp = async ({ identifier, otp }) => {
  if (!identifier || !otp) {
    throw ApiError.badRequest("Identifier and OTP are required");
  }

  const user = await User.findByIdentifier(identifier);

  if (!user || user.isDeleted) {
    throw ApiError.badRequest("Invalid or expired code");
  }

  if (user.emailVerified) {
    // Idempotent — a double-submit (double click, browser back button)
    // shouldn't error out on an already-completed verification.
    return {
      success: true,
      message: "Email already verified.",
      data: { userId: user._id, emailVerified: true }
    };
  }

  await verifyOtpCode({
    email: user.email,
    purpose: OTP_PURPOSE.EMAIL_VERIFICATION,
    otp
  });

  user.emailVerified = true;
  await user.save();

  await notify(NOTIFICATION_EVENTS.EMAIL_VERIFIED, {
    userId: user._id,
    data: {},
    meta: {}
  });

  logger.info("Email verified", { module: "Auth", userId: user._id });

  return {
    success: true,
    message: "Email verified successfully.",
    data: { userId: user._id, emailVerified: true }
  };
};

module.exports = { sendVerificationOtp, resendVerificationOtp, verifyEmailOtp };