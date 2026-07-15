// backend/src/modules/analytics/models/UserStatistics.js
//
// Per-user cached stats, recomputed nightly by nightlyAggregation.cron.js.
// Deliberately does NOT store careerScore. Career Score is always derived
// at read time from these raw numbers via careerScore.service.js — if the
// weighting formula changes (careerScore.config.js), every user's score
// is correct on the next read, with zero backfill/migration needed.
//
// One document per user (upsert on recompute), not a growing log — this
// is the "cache", AnalyticsEvent is the "log".

const mongoose = require("mongoose");

const userStatisticsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },
    profileCompletion: { type: Number, default: 0 },   // copied from Profile.profileCompletion
    skillsVerified: { type: Number, default: 0 },       // count of Skill docs for this user
    resumeScore: { type: Number, default: 0 },           // Resume.atsScore of default resume
    learningHours: { type: Number, default: 0 },         // derived from LearningProgress (see aggregation service)
    jobsApplied: { type: Number, default: 0 },            // count of JobApplication for this user
    mentorshipSessions: { type: Number, default: 0 },     // count of completed MentorSession as studentId
    eventsAttended: { type: Number, default: 0 },          // count of EventRegistration with attended status
    lastComputedAt: {
      type: Date,
      default: Date.now
    }
  },
  { versionKey: false, timestamps: false }
);

module.exports = mongoose.model("UserStatistics", userStatisticsSchema);
