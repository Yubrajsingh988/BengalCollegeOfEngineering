// backend/src/modules/otp/models/Otp.js
//
// PHASE 0 — one collection, two purposes (see OTP_PURPOSE below), reused
// by Phase 1 (forgot-password) and Phase 2 (email verification). Kept
// deliberately separate from User.js — same reasoning the original
// architecture doc gave: OTPs are short-lived security artifacts, not
// user profile data, and mixing them into the User document would mean
// every login/profile read also touches OTP churn.
//
// NOTE ON TTL: this collection intentionally does NOT use a Mongo TTL
// index to auto-delete expired docs. Reason: `sendCount` / `windowStart`
// (the daily-send-limit counters used by otp.service.js) live on the
// SAME document as the OTP itself. If Mongo auto-deleted the doc 5
// minutes after `expiresAt`, the daily counter would silently reset
// every 5 minutes too — completely defeating the "max 10 OTPs/day" cap
// from the security requirements. Expiry is instead enforced in
// application logic (otp.service.js checks `expiresAt` on every read).
// A stale, never-reused doc just sits here harmlessly until the next
// request for that email+purpose overwrites it — negligible storage
// cost for a doc this small.

const mongoose = require("mongoose");

const OTP_PURPOSE = Object.freeze({
  EMAIL_VERIFICATION: "email_verification",
  PASSWORD_RESET: "password_reset"
});

const OTP_PURPOSE_VALUES = Object.freeze(Object.values(OTP_PURPOSE));

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },

    purpose: {
      type: String,
      enum: OTP_PURPOSE_VALUES,
      required: true
    },

    otpHash: {
      type: String,
      required: true
    },

    expiresAt: {
      type: Date,
      required: true
    },

    attempts: {
      type: Number,
      default: 0
    },

    // Rolling 24h window counters for the daily send cap — see
    // "NOTE ON TTL" above for why these live on this doc instead of a
    // separate always-fresh collection.
    sendCount: {
      type: Number,
      default: 0
    },

    windowStart: {
      type: Date,
      default: Date.now
    },

    lastSentAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// One active OTP per (email, purpose) — otp.service.js finds-then-saves
// this doc rather than always inserting a new one, so this index is
// primarily a lookup-speed index. Uniqueness is enforced by that
// find-or-create app logic rather than a DB-level unique constraint,
// since a unique index + upsert race doesn't cleanly fit the
// "conditionally reset counters" logic otp.service.js needs.
otpSchema.index({ email: 1, purpose: 1 });

const Otp = mongoose.model("Otp", otpSchema);

module.exports = Otp;
module.exports.OTP_PURPOSE = OTP_PURPOSE;