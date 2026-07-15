// backend/src/modules/auth/controllers/verifyEmail.controller.js
const { verifyEmailOtp, resendVerificationOtp } = require("../services/verifyEmail.service");
const sendResponse = require("../../../shared/response/sendResponse");
const logger = require("../../../shared/logger/logger");

const verifyEmailController = async (req, res, next) => {
  try {
    const result = await verifyEmailOtp({
      identifier: req.body.identifier,
      otp: req.body.otp
    });

    logger.info("Email verification handled", { module: "Auth" });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("Email verification failed", error, { module: "Auth" });
    next(error);
  }
};

const resendVerificationController = async (req, res, next) => {
  try {
    const result = await resendVerificationOtp({
      identifier: req.body.identifier
    });

    logger.info("Resend verification handled", { module: "Auth" });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("Resend verification failed", error, { module: "Auth" });
    next(error);
  }
};

module.exports = { verifyEmailController, resendVerificationController };