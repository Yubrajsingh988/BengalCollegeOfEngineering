// backend/src/modules/notification/services/otp.service.js
//
// PHASE 0 — Notification Infra Foundation.
// Central place for the whole OTP lifecycle: generate -> hash -> store
// -> verify. Used by BOTH upcoming flows (Phase 1: forgot-password,
// Phase 2: email verification) via the `purpose` field on the Otp
// model — one service, two purposes, same pattern auth/services/* use
// for sharing User.js across register/login/changePassword.
//
// SECURITY NOTE ON HASHING: a plain sha256(otp) of a 6-digit code is
// NOT safe to store, even though it's technically "hashed". There are
// only 1,000,000 possible 6-digit codes, so a leaked hash can be
// brute-forced offline in well under a second on any modern machine —
// no salt helps here, it's a straight lookup-table problem, unlike an
// 8+ char password. Instead we HMAC the OTP with a server-only secret
// (OTP_HASH_SECRET, never stored in the DB), so an attacker who only
// gets the database — not the .env — still cannot brute-force it
// offline; they'd need the secret too. This is conceptually the same
// protection bcrypt gives passwords, via a different mechanism (HMAC
// pepper vs adaptive salt+cost) since OTPs are verified frequently and
// don't need bcrypt's deliberate slowness.

const crypto = require("crypto");
const Otp = require("../../otp/models/Otp");
const ApiError = require("../../../shared/errors/ApiError");
const logger = require("../../../shared/logger/logger");

const OTP_LENGTH = 6;
const OTP_EXPIRY_MS = 5 * 60 * 1000;         // 5 minutes — matches architecture doc
const RESEND_COOLDOWN_MS = 60 * 1000;        // 60 seconds between sends — matches doc
const MAX_DAILY_SENDS = 10;                  // per email+purpose per rolling 24h — matches doc
const MAX_VERIFY_ATTEMPTS = 5;               // per generated OTP — matches doc
const DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;

// crypto.randomInt is CSPRNG-backed (unlike Math.random, which is NOT
// safe for security codes) — important because an OTP is a security
// boundary, not just a UX nicety.
const generateOtp = () =>
  crypto.randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, "0");

const hashOtp = (otp) => {
  if (!process.env.OTP_HASH_SECRET) {
    // Fail loud, not silent — an unpeppered OTP hash defeats the whole
    // point of hashing it (see SECURITY NOTE above).
    throw ApiError.internal("OTP hashing is misconfigured");
  }
  return crypto.createHmac("sha256", process.env.OTP_HASH_SECRET).update(otp).digest("hex");
};

/**
 * Generates a fresh OTP for (email, purpose), enforcing resend cooldown
 * and the daily send cap. Returns the PLAIN otp — the caller (a request
 * service in Phase 1/2) is responsible for emailing it via
 * email.service.js and must never log or persist the plain value.
 */
const createOtp = async ({ email, purpose }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const now = new Date();

  let record = await Otp.findOne({ email: normalizedEmail, purpose });

  if (record) {
    // Resend cooldown — stops a "resend OTP" button being hammered.
    const msSinceLastSend = now - record.lastSentAt;
    if (msSinceLastSend < RESEND_COOLDOWN_MS) {
      const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - msSinceLastSend) / 1000);
      throw new ApiError(429, `Please wait ${waitSeconds}s before requesting another OTP`);
    }

    // Daily cap — rolling 24h window anchored at first send, reset only
    // once the window has fully elapsed. Deliberately NOT reset by OTP
    // expiry (5 min) — see Otp.js "NOTE ON TTL" for why: resetting on
    // expiry would make the daily cap trivially bypassable by waiting
    // 5 minutes between requests.
    const windowExpired = now - record.windowStart > DAILY_WINDOW_MS;
    if (windowExpired) {
      record.windowStart = now;
      record.sendCount = 0;
    }

    if (record.sendCount >= MAX_DAILY_SENDS) {
      throw new ApiError(429, "Daily OTP limit reached. Try again after 24 hours.");
    }
  } else {
    record = new Otp({ email: normalizedEmail, purpose, windowStart: now, sendCount: 0 });
  }

  const plainOtp = generateOtp();

  record.otpHash = hashOtp(plainOtp);
  record.expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);
  record.attempts = 0;               // fresh OTP = fresh attempt budget
  record.sendCount += 1;
  record.lastSentAt = now;

  await record.save();

  // Never log the plain OTP itself — only that one was issued.
  logger.info(`OTP generated for ${normalizedEmail} [${purpose}]`);

  return { otp: plainOtp, expiresInMinutes: OTP_EXPIRY_MS / 60000 };
};

/**
 * Verifies a submitted OTP for (email, purpose). Throws on any failure
 * (not found, expired, too many attempts, mismatch) — callers surface
 * these as-is via next(error), same as every other ApiError in the app.
 * On success the record is deleted immediately: an OTP is single-use,
 * even within its own 5-minute expiry window, so it can never be replayed.
 */
const verifyOtpCode = async ({ email, purpose, otp }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const record = await Otp.findOne({ email: normalizedEmail, purpose });

  if (!record) {
    throw ApiError.badRequest("No OTP requested for this email, or it has already been used");
  }

  if (record.expiresAt < new Date()) {
    await Otp.deleteOne({ _id: record._id });
    throw ApiError.badRequest("OTP has expired. Please request a new one.");
  }

  if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
    // Lock this OTP out entirely rather than letting attempts keep
    // climbing forever — forces a fresh OTP (and fresh cooldown) after
    // repeated wrong guesses, which is what actually stops brute force.
    await Otp.deleteOne({ _id: record._id });
    throw new ApiError(429, "Too many incorrect attempts. Please request a new OTP.");
  }

  const isMatch = hashOtp(otp) === record.otpHash;

  if (!isMatch) {
    record.attempts += 1;
    await record.save();
    const remaining = MAX_VERIFY_ATTEMPTS - record.attempts;
    throw ApiError.badRequest(`Invalid OTP. ${remaining} attempt(s) remaining.`);
  }

  await Otp.deleteOne({ _id: record._id });

  logger.info(`OTP verified for ${normalizedEmail} [${purpose}]`);

  return true;
};

module.exports = { createOtp, verifyOtpCode, OTP_EXPIRY_MS };