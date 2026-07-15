// backend/src/modules/auth/services/resetPassword.service.js
//
// PHASE 1 — REWRITTEN. This used to check `resetSecret !==
// process.env.PASSWORD_RESET_SECRET` — a single static secret shared
// across EVERY user on the platform. Anyone who obtained that one
// secret (leak, log, old commit, ex-dev) could reset ANY account's
// password just by knowing their identifier, with zero proof they
// owned that account's email. That check is gone. In its place: a
// short-lived `resetToken` JWT that only exists because the caller
// already proved email ownership via OTP in forgotPasswordVerify.service.js.

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const validatePassword = require("../../../shared/utils/passwordValidator");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");
const { notify } = require("../../notification/listeners/notification.listener");
const { NOTIFICATION_EVENTS } = require("../../notification/constants/notification.constants");

const resetPassword = async ({ resetToken, newPassword }) => {
  if (!resetToken || !newPassword) {
    throw ApiError.badRequest("Reset token and new password are required");
  }

  let decoded;
  try {
    decoded = jwt.verify(resetToken, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });
  } catch (error) {
    // Covers both expiry (TokenExpiredError) and tampering
    // (JsonWebTokenError) — same generic message for both, no reason
    // to tell a caller WHY their token is invalid.
    throw ApiError.unauthorized("Invalid or expired reset token. Please request a new one.");
  }

  // Rejects a normal 7-day login access token being replayed here —
  // login tokens never carry this claim. See forgotPasswordVerify
  // .service.js for the full reasoning.
  if (decoded.purpose !== "password_reset") {
    throw ApiError.unauthorized("Invalid reset token.");
  }

  try {
    validatePassword(newPassword);
  } catch (error) {
    throw ApiError.badRequest(error.message);
  }

  const user = await User.findById(decoded.id).select("+passwordHash");

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  if (user.isDeleted) {
    throw ApiError.unauthorized("Account no longer available");
  }

  if (user.accountStatus === "suspended") {
    throw ApiError.forbidden("Account suspended");
  }

  if (user.accountStatus === "rejected") {
    throw ApiError.forbidden("Account rejected");
  }

  // Single-use enforcement: the token was minted with the user's
  // tokenVersion AT THAT MOMENT. If it's changed since (this token was
  // already used once and invalidateSessions() bumped it, or the user
  // logged out / changed password elsewhere in the meantime), the
  // token is stale and rejected — even though the JWT signature and
  // expiry are still technically valid.
  if (decoded.tokenVersion !== (user.tokenVersion || 0)) {
    throw ApiError.unauthorized("Reset token is no longer valid. Please request a new one.");
  }

  const isSamePassword = await user.comparePassword(newPassword);

  if (isSamePassword) {
    throw ApiError.badRequest("New password must be different from current password");
  }

  await user.setPassword(newPassword);

  user.loginAttempts = 0;
  user.lockUntil = null;
  user.lastSeenAt = new Date();

  // Bumps tokenVersion and saves — this is what makes the resetToken
  // single-use (see comment above) AND logs out every other active
  // session, same as changePassword.service.js does.
  await user.invalidateSessions();

  // Same security-relevant event changePassword.service.js fires —
  // the user should be alerted the same way regardless of WHICH flow
  // changed their password. Fire-and-forget, never throws.
  await notify(NOTIFICATION_EVENTS.PASSWORD_CHANGED, {
    userId: user._id,
    data: {},
    meta: {}
  });

  logger.info("Password reset via OTP flow completed", { module: "Auth", userId: user._id });

  return {
    success: true,
    message: "Password reset successful. Please login again.",
    data: {
      userId: user._id,
      username: user.username,
      tokenVersion: user.tokenVersion
    }
  };
};

module.exports = { resetPassword };
