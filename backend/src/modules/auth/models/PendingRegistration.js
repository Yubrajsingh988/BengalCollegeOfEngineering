// backend/src/modules/auth/models/PendingRegistration.js
const mongoose = require("mongoose");

const pendingRegistrationSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["student", "faculty", "alumni"],
      required: true
    },
    username: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    searchUsername: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true
    },
    identityId: {
      type: String,
      default: null,
      uppercase: true,
      trim: true
    },
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

pendingRegistrationSchema.index({ email: 1 }, { unique: true });
pendingRegistrationSchema.index({ username: 1 });
pendingRegistrationSchema.index({ identityId: 1 });
pendingRegistrationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("PendingRegistration", pendingRegistrationSchema);
