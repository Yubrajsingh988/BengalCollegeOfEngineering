// backend/src/modules/auth/validators/forgotPassword.validator.js
//
// PHASE 1 — validators for the two new steps. Same trim-then-reassign
// pattern as resetPassword.validator.js / login validators already use
// in this module.

const ApiError = require("../../../shared/errors/ApiError");

const forgotPasswordRequestValidator = (req, res, next) => {
  let { identifier } = req.body;

  if (typeof identifier !== "string" || !identifier.trim()) {
    return next(ApiError.badRequest("Email or username is required"));
  }

  req.body = { identifier: identifier.trim() };

  next();
};

const forgotPasswordVerifyValidator = (req, res, next) => {
  let { identifier, otp } = req.body;

  if (typeof identifier !== "string" || !identifier.trim()) {
    return next(ApiError.badRequest("Identifier is required"));
  }

  if (typeof otp !== "string" || !otp.trim()) {
    return next(ApiError.badRequest("OTP is required"));
  }

  const trimmedOtp = otp.trim();

  // Fail fast on obviously malformed input before it ever reaches
  // otp.service.js (which would otherwise burn one of the 5 verify
  // attempts on something that was never going to match).
  if (!/^\d{6}$/.test(trimmedOtp)) {
    return next(ApiError.badRequest("OTP must be a 6-digit code"));
  }

  req.body = { identifier: identifier.trim(), otp: trimmedOtp };

  next();
};

module.exports = { forgotPasswordRequestValidator, forgotPasswordVerifyValidator };