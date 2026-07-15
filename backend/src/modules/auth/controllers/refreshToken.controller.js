// backend/src/modules/auth/controllers/refreshToken.controller.js
const { refreshAccessToken } = require("../services/refreshToken.service");
const sendResponse = require("../../../shared/response/sendResponse");
const logger = require("../../../shared/logger/logger");
const {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions
} = require("./login.controller");

const refreshTokenController = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;

    const result = await refreshAccessToken(rawRefreshToken, {
      userAgent: req.get("user-agent") || null,
      ipAddress: req.ip || null
    });

    res.cookie(REFRESH_COOKIE_NAME, result.data.refreshToken, refreshCookieOptions());

    logger.info("Access token refreshed", { module: "Auth" });

    return sendResponse(res, {
      success: true,
      message: result.message,
      data: {
        accessToken: result.data.accessToken,
        refreshToken: result.data.refreshToken,
        refreshTokenExpiresAt: result.data.refreshTokenExpiresAt
      }
    });
  } catch (error) {
    logger.warn("Refresh token request failed", {
      module: "Auth",
      error: error.message
    });
    next(error);
  }
};

module.exports = { refreshTokenController };
