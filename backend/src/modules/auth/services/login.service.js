// backend/src/modules/auth/services/login.service.js
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const User = require("../models/User");
const ApiError = require("../../../shared/errors/ApiError");

const ACCESS_EXPIRES_IN = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || "30d";
const MAX_REFRESH_SESSIONS = 10;

const parseDurationMs = (value, fallbackMs) => {
  if (!value) return fallbackMs;
  if (/^\d+$/.test(String(value))) return Number(value) * 1000;

  const match = String(value).trim().match(/^(\d+)\s*(s|m|h|d)$/i);
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000
  };

  return amount * multipliers[match[2].toLowerCase()];
};

const REFRESH_EXPIRES_MS = parseDurationMs(
  REFRESH_EXPIRES_IN,
  30 * 24 * 60 * 60 * 1000
);

const generateAccessToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      username: user.username,
      tokenVersion: user.tokenVersion || 0
    },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN, algorithm: "HS256" }
  );

const generateSessionId = () => crypto.randomBytes(24).toString("hex");

const generateRefreshToken = (user, sessionId = generateSessionId()) => ({
  token: jwt.sign(
    {
      id: user._id,
      tokenVersion: user.tokenVersion || 0,
      sessionId
    },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN, algorithm: "HS256" }
  ),
  sessionId
});

const persistRefreshToken = async (
  user,
  rawToken,
  { sessionId, userAgent = null, ipAddress = null } = {}
) => {
  const now = new Date();
  const tokenHash = await bcrypt.hash(rawToken, 10);
  const expiresAt = new Date(now.getTime() + REFRESH_EXPIRES_MS);

  const activeTokens = (user.refreshTokens || [])
    .filter((entry) => entry.expiresAt && entry.expiresAt > now)
    .filter((entry) => entry.sessionId !== sessionId)
    .slice(-(MAX_REFRESH_SESSIONS - 1));

  activeTokens.push({
    sessionId,
    tokenHash,
    expiresAt,
    userAgent,
    ipAddress,
    createdAt: now,
    lastUsedAt: now
  });

  user.refreshTokens = activeTokens;
  await user.save();

  return { sessionId, expiresAt };
};

const loginUser = async ({ identifier, password, userAgent = null, ipAddress = null }) => {
  if (!identifier || !password) {
    throw ApiError.badRequest("Identifier and password are required");
  }

  if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
    throw ApiError.internal("JWT configuration missing");
  }

  const user = await User.findByIdentifier(identifier);

  if (!user) {
    throw ApiError.unauthorized("Invalid credentials");
  }

  if (user.isDeleted) {
    throw ApiError.unauthorized("Account no longer available");
  }

  if (user.accountStatus === "suspended") {
    throw ApiError.forbidden(
      user.isBanned()
        ? "Account has been banned. Contact administrator."
        : "Account suspended. Contact administrator."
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

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    await user.markLoginFailure();
    throw ApiError.unauthorized("Invalid credentials");
  }

  await user.markLoginSuccess();

  const accessToken = generateAccessToken(user);
  const refresh = generateRefreshToken(user);
  const session = await persistRefreshToken(user, refresh.token, {
    sessionId: refresh.sessionId,
    userAgent,
    ipAddress
  });

  return {
    success: true,
    message: "Login successful",
    data: {
      accessToken,
      refreshToken: refresh.token,
      refreshTokenExpiresAt: session.expiresAt,
      user: {
        id: user._id,
        role: user.role,
        username: user.username,
        email: user.email,
        identityId: user.identityId,
        accountStatus: user.accountStatus,
        emailVerified: user.emailVerified,
        profileCreated: user.profileCreated,
        tokenVersion: user.tokenVersion || 0
      }
    }
  };
};

module.exports = {
  loginUser,
  generateAccessToken,
  generateRefreshToken,
  generateSessionId,
  persistRefreshToken,
  parseDurationMs,
  REFRESH_EXPIRES_MS
};
