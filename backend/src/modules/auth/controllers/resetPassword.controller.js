// backend/src/modules/auth/controllers/resetPassword.controller.js
//
// PHASE 1 — REWRITTEN. Old version logged req.body.identifier and
// req.body.resetSecret, neither of which exist in the new flow — this
// now takes resetToken + newPassword and, importantly, never logs
// either (a reset token is a bearer credential for 10 minutes, and a
// password should obviously never touch a log line).

const { resetPassword } = require("../services/resetPassword.service");
const sendResponse = require("../../../shared/response/sendResponse");
const logger = require("../../../shared/logger/logger");

const resetPasswordController = async (req, res, next) => {
  try {
    const result = await resetPassword({
      resetToken: req.body.resetToken,
      newPassword: req.body.newPassword
    });

    logger.info("Password reset successful", {
      module: "Auth",
      userId: result.data.userId
    });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("Password reset failed", error, { module: "Auth" });
    next(error);
  }
};

module.exports = { resetPasswordController };