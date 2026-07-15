// backend/src/modules/auth/validators/resetPassword.validator.js
//
// PHASE 1 — REWRITTEN. Old fields were `identifier` + `resetSecret` +
// `newPassword`, matching the static-secret flow that's now removed.
// New fields are `resetToken` (issued by forgotPasswordVerify) +
// `newPassword`.

const ApiError = require("../../../shared/errors/ApiError");

const resetPasswordValidator = (req, res, next) => {
  let { resetToken, newPassword } = req.body;

  if (typeof resetToken !== "string" || !resetToken.trim()) {
    return next(ApiError.badRequest("Reset token is required"));
  }

  if (typeof newPassword !== "string" || !newPassword.trim()) {
    return next(ApiError.badRequest("New password is required"));
  }

  req.body = {
    resetToken: resetToken.trim(),
    newPassword: newPassword.trim()
  };

  next();
};

module.exports = { resetPasswordValidator };