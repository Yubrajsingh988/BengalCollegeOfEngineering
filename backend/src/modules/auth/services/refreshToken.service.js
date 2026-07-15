// backend/src/modules/auth/services/refreshToken.service.js
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");
const {
  generateAccessToken,
  generateRefreshToken,
  persistRefreshToken
} = require("./login.service");

const selectRefreshUserFields = [
  "role",
  "username",
  "email",
  "identityId",
  "tokenVersion",
  "accountStatus",
  "suspensionType",
  "isDeleted",
  "lockUntil",
  "refreshTokens"
].join(" ");

const assertRefreshAllowed = (user) => {
  if (user.isDeleted) {
    throw ApiError.unauthorized("Account no longer available");
  }

  if (user.accountStatus === "suspended") {
    throw ApiError.forbidden(
      user.isBanned() ? "Account has been banned." : "Account suspended."
    );
  }

  if (user.accountStatus === "rejected") {
    throw ApiError.forbidden("Account rejected.");
  }

  if (user.accountStatus === "pending") {
    throw ApiError.forbidden("Account verification pending.");
  }

  if (user.isLocked()) {
    throw ApiError.forbidden("Account temporarily locked. Try again later.");
  }
};

const refreshAccessToken = async (rawRefreshToken, context = {}) => {
  if (!rawRefreshToken) {
    throw ApiError.unauthorized("Refresh token missing");
  }

  if (!process.env.JWT_REFRESH_SECRET) {
    throw ApiError.internal("JWT refresh configuration missing");
  }

  let decoded;
  try {
    decoded = jwt.verify(rawRefreshToken, process.env.JWT_REFRESH_SECRET, {
      algorithms: ["HS256"]
    });
  } catch (error) {
    throw ApiError.unauthorized("Invalid or expired refresh token");
  }

  if (!decoded.id || typeof decoded.tokenVersion !== "number" || !decoded.sessionId) {
    throw ApiError.unauthorized("Invalid refresh token payload");
  }

  const user = await User.findById(decoded.id).select(selectRefreshUserFields);

  if (!user) {
    throw ApiError.unauthorized("User not found");
  }

  assertRefreshAllowed(user);

  if (decoded.tokenVersion !== (user.tokenVersion || 0)) {
    throw ApiError.unauthorized("Session expired. Please login again.");
  }

  const now = new Date();
  const sessions = user.refreshTokens || [];
  const session = sessions.find((entry) => entry.sessionId === decoded.sessionId);

  if (!session || !session.expiresAt || session.expiresAt < now) {
    user.refreshTokens = sessions.filter(
      (entry) => entry.expiresAt && entry.expiresAt > now
    );
    await user.save();
    throw ApiError.unauthorized("Refresh token expired. Please login again.");
  }

  const matchesStored = await bcrypt.compare(rawRefreshToken, session.tokenHash);

  if (!matchesStored) {
    logger.error("Refresh token reuse detected; invalidating all sessions", {
      module: "Auth",
      userId: user._id,
      sessionId: decoded.sessionId
    });
    await user.invalidateSessions();
    throw ApiError.unauthorized("Session invalid. Please login again.");
  }

  const newAccessToken = generateAccessToken(user);
  const refresh = generateRefreshToken(user, decoded.sessionId);
  const persisted = await persistRefreshToken(user, refresh.token, {
    sessionId: decoded.sessionId,
    userAgent: context.userAgent || session.userAgent || null,
    ipAddress: context.ipAddress || session.ipAddress || null
  });

  logger.info("Access token refreshed", {
    module: "Auth",
    userId: user._id,
    sessionId: decoded.sessionId
  });

  return {
    success: true,
    message: "Token refreshed",
    data: {
      accessToken: newAccessToken,
      refreshToken: refresh.token,
      refreshTokenExpiresAt: persisted.expiresAt
    }
  };
};

module.exports = { refreshAccessToken };
