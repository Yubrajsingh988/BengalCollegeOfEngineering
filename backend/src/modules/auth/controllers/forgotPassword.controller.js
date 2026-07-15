// backend/src/modules/auth/controllers/forgotPassword.controller.js
//
// PHASE 1 — thin controllers, same shape as login.controller.js /
// resetPassword.controller.js: pull body fields, call service, log,
// respond, or forward to error middleware via next(error).

const { requestPasswordReset } = require("../services/forgotPasswordRequest.service");
const { verifyPasswordResetOtp } = require("../services/forgotPasswordVerify.service");
const sendResponse = require("../../../shared/response/sendResponse");
const logger = require("../../../shared/logger/logger");

const forgotPasswordRequestController = async (req, res, next) => {
  try {
    const result = await requestPasswordReset({
      identifier: req.body.identifier
    });

    // Deliberately no identifier in this success log's metadata beyond
    // what requestPasswordReset.service.js itself already logs — keeps
    // this controller from being a second place that could leak which
    // identifiers exist if log access is ever broader than DB access.
    logger.info("Forgot-password request handled", { module: "Auth" });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("Forgot-password request failed", error, { module: "Auth" });
    next(error);
  }
};

const forgotPasswordVerifyController = async (req, res, next) => {
  try {
    const result = await verifyPasswordResetOtp({
      identifier: req.body.identifier,
      otp: req.body.otp
    });

    logger.info("Forgot-password OTP verified", { module: "Auth" });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("Forgot-password OTP verification failed", error, { module: "Auth" });
    next(error);
  }
};

module.exports = { forgotPasswordRequestController, forgotPasswordVerifyController };