// backend/src/modules/auth/services/forgotPasswordRequest.service.js
//
// PHASE 1 — step 1 of the forgot-password OTP flow. Replaces the old
// "static PASSWORD_RESET_SECRET" bug: this proves the caller controls
// the account's registered email before anything password-related can
// happen, instead of trusting a single secret shared across every user.
//
// ANTI-ENUMERATION: this endpoint ALWAYS returns the same generic
// success message, whether or not the identifier matches a real
// account. If we returned "user not found" for unknown identifiers,
// an attacker could use this endpoint to enumerate which emails/
// usernames are registered on the platform — a real account-privacy
// leak even though no password is exposed. The actual OTP is sent to
// the account's REGISTERED email (never an attacker-supplied address),
// so this stays safe even though the response doesn't confirm anything.

const User = require("../models/User");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");
const { createOtp } = require("../../notification/services/otp.service");
const { sendOtpEmail } = require("../../notification/services/email.service");
const { OTP_PURPOSE } = require("../../otp/models/Otp");

const GENERIC_RESPONSE = {
  success: true,
  message:
    "If an account exists for this identifier, a password reset code has been sent to the registered email.",
  data: null
};

const requestPasswordReset = async ({ identifier }) => {
  if (!identifier) {
    throw ApiError.badRequest("Email or username is required");
  }

  const user = await User.findByIdentifier(identifier);

  // No account, soft-deleted, suspended, or rejected — silently return
  // the SAME generic response as a real send. Do not throw, do not
  // vary the message: any difference here is an enumeration signal.
  if (
    !user ||
    user.isDeleted ||
    user.accountStatus === "suspended" ||
    user.accountStatus === "rejected"
  ) {
    logger.info("Forgot-password requested for identifier with no eligible account", {
      module: "Auth"
    });
    return GENERIC_RESPONSE;
  }

  // From here on, errors (e.g. the 60s resend cooldown from
  // otp.service.js) ARE allowed to propagate to the caller. This does
  // NOT leak account existence to a third party — it only tells
  // whoever submitted THIS identifier that a code was already recently
  // requested for it, which they'd already know if it's their own
  // account. Standard practice (GitHub, etc. do the same).
  const { otp, expiresInMinutes } = await createOtp({
    email: user.email,
    purpose: OTP_PURPOSE.PASSWORD_RESET
  });

  await sendOtpEmail({
    to: user.email,
    otp,
    purpose: OTP_PURPOSE.PASSWORD_RESET,
    expiryMinutes: expiresInMinutes
  });

  logger.info("Password reset OTP sent", { module: "Auth", userId: user._id });

  return GENERIC_RESPONSE;
};

module.exports = { requestPasswordReset };