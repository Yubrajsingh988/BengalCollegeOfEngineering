// backend/src/modules/auth/controllers/register.controller.js
const {
  registerUser,
  verifyRegistrationOtp,
  resendRegistrationOtp
} = require("../services/register.service");
const sendResponse = require("../../../shared/response/sendResponse");
const logger = require("../../../shared/logger/logger");

const registerController = async (req, res, next) => {
  try {
    const result = await registerUser({
      role: req.body.role,
      username: req.body.username,
      email: req.body.email,
      password: req.body.password,
      identityId: req.body.identityId,
      fullName: req.body.fullName
    });

    logger.info("Registration verification OTP sent", {
      module: "Auth",
      email: result.data.email,
      role: result.data.role
    });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("User registration failed", error, {
      module: "Auth",
      email: req.body.email,
      username: req.body.username
    });
    next(error);
  }
};

const verifyRegistrationController = async (req, res, next) => {
  try {
    const result = await verifyRegistrationOtp({
      identifier: req.body.identifier,
      otp: req.body.otp
    });

    logger.info("User registered", {
      module: "Auth",
      userId: result.data.userId,
      role: result.data.role
    });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("Registration verification failed", error, {
      module: "Auth",
      identifier: req.body.identifier
    });
    next(error);
  }
};

const resendRegistrationOtpController = async (req, res, next) => {
  try {
    const result = await resendRegistrationOtp({
      identifier: req.body.identifier
    });

    logger.info("Registration verification OTP resent", {
      module: "Auth",
      identifier: req.body.identifier
    });

    return sendResponse(res, result);
  } catch (error) {
    logger.error("Registration OTP resend failed", error, {
      module: "Auth",
      identifier: req.body.identifier
    });
    next(error);
  }
};

module.exports = {
  registerController,
  verifyRegistrationController,
  resendRegistrationOtpController
};
