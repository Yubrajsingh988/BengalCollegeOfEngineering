// backend/src/modules/auth/validators/verifyEmail.validator.js
const ApiError = require("../../../shared/errors/ApiError");

const verifyEmailValidator = (req, res, next) => {
  let { identifier, otp } = req.body;

  if (typeof identifier !== "string" || !identifier.trim()) {
    return next(ApiError.badRequest("Identifier is required"));
  }

  if (typeof otp !== "string" || !otp.trim()) {
    return next(ApiError.badRequest("OTP is required"));
  }

  const trimmedOtp = otp.trim();

  if (!/^\d{6}$/.test(trimmedOtp)) {
    return next(ApiError.badRequest("OTP must be a 6-digit code"));
  }

  req.body = { identifier: identifier.trim(), otp: trimmedOtp };

  next();
};

const resendVerificationValidator = (req, res, next) => {
  let { identifier } = req.body;

  if (typeof identifier !== "string" || !identifier.trim()) {
    return next(ApiError.badRequest("Email or username is required"));
  }

  req.body = { identifier: identifier.trim() };

  next();
};

module.exports = { verifyEmailValidator, resendVerificationValidator };