// backend/src/modules/auth/controllers/logout.controller.js
const { logoutUser } = require("../services/logout.service");
const sendResponse = require("../../../shared/response/sendResponse");
const logger = require("../../../shared/logger/logger");
const {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions
} = require("./login.controller");

const logoutController = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
    const result = await logoutUser(req.user.id, rawRefreshToken);

    const { maxAge, ...clearOptions } = refreshCookieOptions();
    res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);

    logger.info("User logged out", {
      module: "Auth",
      userId: req.user.id
    });

    return sendResponse(res, {
      success: result.success,
      message: result.message,
      data: result.data
    });
  } catch (error) {
    logger.error("Logout failed", error, {
      module: "Auth",
      userId: req.user?.id
    });
    next(error);
  }
};

module.exports = {
  logoutController
};
