// backend/src/modules/auth/services/logout.service.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../../../shared/errors/ApiError");

const getRefreshSessionId = (rawRefreshToken) => {
  if (!rawRefreshToken || !process.env.JWT_REFRESH_SECRET) {
    return null;
  }

  try {
    const decoded = jwt.verify(rawRefreshToken, process.env.JWT_REFRESH_SECRET, {
      algorithms: ["HS256"]
    });
    return decoded.sessionId || null;
  } catch (error) {
    return null;
  }
};

const logoutUser = async (userId, rawRefreshToken = null) => {
  if (!userId) {
    throw ApiError.badRequest("User ID is required");
  }

  const sessionId = getRefreshSessionId(rawRefreshToken);
  const user = await User.findById(userId).select("_id isDeleted refreshTokens lastSeenAt");

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  if (user.isDeleted) {
    throw ApiError.unauthorized("Account no longer available");
  }

  user.lastSeenAt = new Date();

  if (sessionId) {
    user.refreshTokens = (user.refreshTokens || []).filter(
      (entry) => entry.sessionId !== sessionId
    );
  } else {
    await user.invalidateSessions();
    return {
      success: true,
      message: "Logout successful",
      data: {
        userId: user._id,
        invalidated: "all"
      }
    };
  }

  await user.save();

  return {
    success: true,
    message: "Logout successful",
    data: {
      userId: user._id,
      invalidated: "current"
    }
  };
};

module.exports = { logoutUser };
