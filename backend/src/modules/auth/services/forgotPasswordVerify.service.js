// backend/src/modules/auth/services/forgotPasswordVerify.service.js
//
// PHASE 1 — step 2 of the forgot-password OTP flow. Verifies the OTP
// proves email ownership, then issues a short-lived, single-purpose
// JWT (`resetToken`) that resetPassword.service.js will accept in step 3.
//
// WHY A RESET TOKEN INSTEAD OF LETTING STEP 3 TAKE THE OTP DIRECTLY:
// separating "verify OTP" from "set new password" into two calls lets
// the frontend show a "choose new password" screen without re-asking
// for the OTP, while still keeping the whole exchange scoped to a
// short 10-minute window and a single account.
//
// WHY REUSE JWT_SECRET INSTEAD OF A NEW ENV VAR: the resetToken payload
// includes `purpose: "password_reset"`, which a normal login access
// token never has — resetPassword.service.js rejects any token missing
// that exact claim. That, plus a 10-minute expiry far shorter than the
// 7-day login token, is sufficient separation without adding another
// secret to manage. The `tokenVersion` claim below is the other half
// of the safety net — see the comment on it.

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");
const { verifyOtpCode } = require("../../notification/services/otp.service");
const { OTP_PURPOSE } = require("../../otp/models/Otp");

const RESET_TOKEN_EXPIRY = "10m";

const verifyPasswordResetOtp = async ({ identifier, otp }) => {
  if (!identifier || !otp) {
    throw ApiError.badRequest("Identifier and OTP are required");
  }

  const user = await User.findByIdentifier(identifier);

  // Generic message here too — by this point an attacker would need a
  // valid OTP anyway (low enumeration value), but there's no reason to
  // confirm account existence when we don't have to.
  if (!user || user.isDeleted) {
    throw ApiError.badRequest("Invalid or expired code");
  }

  // Throws with specific, safe-to-show messages (expired / too many
  // attempts / mismatch) — these are fine to surface here since the
  // caller already had to know the identifier AND receive the email.
  await verifyOtpCode({
    email: user.email,
    purpose: OTP_PURPOSE.PASSWORD_RESET,
    otp
  });

  // `tokenVersion` is captured at issue time and re-checked in
  // resetPassword.service.js. This makes the resetToken effectively
  // single-use: resetPassword.service.js bumps tokenVersion on success
  // via invalidateSessions(), so a stolen/replayed resetToken (leaked,
  // logged, shoulder-surfed within its 10-minute window) stops working
  // the moment it's been used once — no extra DB table needed, it
  // reuses the same session-invalidation mechanism logout/change-
  // password already rely on.
  const resetToken = jwt.sign(
    {
      id: user._id,
      purpose: "password_reset",
      tokenVersion: user.tokenVersion || 0
    },
    process.env.JWT_SECRET,
    { expiresIn: RESET_TOKEN_EXPIRY, algorithm: "HS256" }
  );

  logger.info("Password reset OTP verified, reset token issued", {
    module: "Auth",
    userId: user._id
  });

  return {
    success: true,
    message: "Code verified. You can now set a new password.",
    data: { resetToken, expiresInMinutes: 10 }
  };
};

module.exports = { verifyPasswordResetOtp };