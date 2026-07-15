// backend/src/modules/analytics/services/analyticsAggregation.service.js
//
// Two separate responsibilities, kept in one file because both are
// read-only cross-module aggregation (same exception adminDashboard.service.js
// already documents: "read-only analytics has always been acceptable...
// only WRITES must go through the owning module's service"):
//
// 1. computeUserStatistics(userId) — pulls current numbers from each
//    module's own model (Profile, Skill, Resume, JobApplication,
//    LearningProgress, MentorSession, EventRegistration) and upserts
//    UserStatistics. Called by the nightly cron, not on every write.
//
// 2. getTrends(days) — reads AnalyticsEvent (NOT the live module models)
//    and groups by day/module. This is the one query shape live
//    .countDocuments() genuinely cannot answer: "how did this change
//    over time", not "what is it right now".
//
// NOTE on learningHours: LearningProgress has no time-tracking field
// (no timeSpent/duration column exists on the model today — only
// completionPercent, openCount, status). "learningHours" below is
// therefore an ESTIMATE: completed resources * 1.5h average read time.
// If real time-on-resource tracking is added later (a timeSpentMinutes
// field on LearningProgress), swap the estimate here for a real $sum —
// nothing else in this file changes.

const mongoose = require("mongoose");
const Profile = require("../../users/models/Profile");
const Skill = require("../../users/models/Skill");
const Resume = require("../../users/models/Resume");
const JobApplication = require("../../jobs/models/JobApplication");
const LearningProgress = require("../../learning/models/LearningProgress");
const MentorSession = require("../../mentorship/models/MentorSession");
const EventRegistration = require("../../events/models/EventRegistration");
const AnalyticsEvent = require("../models/AnalyticsEvent");
const UserStatistics = require("../models/UserStatistics");
const logger = require("../../../shared/logger/logger");

const ESTIMATED_HOURS_PER_COMPLETED_RESOURCE = 1.5;

const computeUserStatistics = async (userId) => {
  const [profile, skillsVerified, defaultResume, jobsApplied, completedResources, mentorshipSessions, eventsAttended] =
    await Promise.all([
      Profile.findOne({ userId }).select("profileCompletion").lean(),
      Skill.countDocuments({ userId }),
      Resume.findOne({ userId, isDefault: true }).select("atsScore").lean(),
      JobApplication.countDocuments({ applicantId: userId }),
      LearningProgress.countDocuments({ userId, status: "completed" }),
      MentorSession.countDocuments({ studentId: userId, status: "completed" }),
      EventRegistration.countDocuments({ userId, status: "attended" })
    ]);

  const stats = {
    userId,
    profileCompletion: profile?.profileCompletion || 0,
    skillsVerified,
    resumeScore: defaultResume?.atsScore || 0,
    learningHours: Math.round(completedResources * ESTIMATED_HOURS_PER_COMPLETED_RESOURCE),
    jobsApplied,
    mentorshipSessions,
    eventsAttended,
    lastComputedAt: new Date()
  };

  await UserStatistics.findOneAndUpdate(
    { userId },
    stats,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return stats;
};

const computeAllUserStatistics = async () => {
  // Only recompute for users who did something in the last 24h, per the
  // AnalyticsEvent log — recomputing every registered user nightly doesn't
  // scale, and inactive users' stats can't have changed anyway.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const activeUserIds = await AnalyticsEvent.distinct("actorId", { createdAt: { $gte: since } });

  let succeeded = 0;
  let failed = 0;

  for (const userId of activeUserIds) {
    try {
      await computeUserStatistics(userId);
      succeeded++;
    } catch (error) {
      failed++;
      logger.error("computeUserStatistics failed for user", { userId, error: error.message });
    }
  }

  return { totalActive: activeUserIds.length, succeeded, failed };
};

// Admin trend endpoint — day-by-day event counts, optionally filtered to
// one module. This is the query .countDocuments() cannot serve.
const getTrends = async ({ days = 30, module = null } = {}) => {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const match = { createdAt: { $gte: since } };
  if (module) match.module = module;

  const results = await AnalyticsEvent.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          module: "$module"
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { "_id.day": 1 } }
  ]);

  return results.map((r) => ({ day: r._id.day, module: r._id.module, count: r.count }));
};

module.exports = { computeUserStatistics, computeAllUserStatistics, getTrends };
