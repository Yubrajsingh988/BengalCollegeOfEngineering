// backend/src/modules/auth/controllers/login.controller.js
const { loginUser, REFRESH_EXPIRES_MS } = require("../services/login.service");
const sendResponse = require("../../../shared/response/sendResponse");
const logger = require("../../../shared/logger/logger");

const REFRESH_COOKIE_NAME = "refreshToken";

const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: REFRESH_EXPIRES_MS,
  path: "/"
});

const loginController = async (req, res, next) => {
  try {
    const result = await loginUser({
      identifier: req.body.identifier,
      password: req.body.password,
      userAgent: req.get("user-agent") || null,
      ipAddress: req.ip || null
    });

    res.cookie(REFRESH_COOKIE_NAME, result.data.refreshToken, refreshCookieOptions());

    logger.info("User logged in", {
      module: "Auth",
      userId: result.data.user.id
    });

    return sendResponse(res, {
      success: true,
      message: result.message,
      data: {
        accessToken: result.data.accessToken,
        refreshToken: result.data.refreshToken,
        refreshTokenExpiresAt: result.data.refreshTokenExpiresAt,
        user: result.data.user
      }
    });
  } catch (error) {
    logger.error("Login failed", error, {
      module: "Auth"
    });
    next(error);
  }
};

module.exports = {
  loginController,
  REFRESH_COOKIE_NAME,
  refreshCookieOptions
};
