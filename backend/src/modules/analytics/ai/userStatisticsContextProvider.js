// backend/src/modules/analytics/ai/userStatisticsContextProvider.js
//
// Same self-registering side-effect pattern as jobContextProvider.js —
// bootstrap.js requires this file once at startup, which calls
// registerContextProvider() internally. If this require is missing from
// bootstrap.js, buildContext() silently returns {} for "userStatistics"
// and the career_insight agent runs with an empty context (this exact
// failure mode already bit jobs/mentorship/events/communities/feed once
// each, per bootstrap.js's own comment — don't repeat it here).
//
// Deliberately reads UserStatistics (the nightly-cron cache), never
// AnalyticsEvent (the raw log) — the AI must only ever see aggregated,
// already-bounded numbers, same "AI never reads raw database" rule the
// architecture doc insisted on.

const { registerContextProvider } = require("../../ai/context/providerRegistry");
const UserStatistics = require("../models/UserStatistics");
const { computeCareerScore } = require("../services/careerScore.service");

registerContextProvider("userStatistics", async (userId) => {
  const stats = await UserStatistics.findOne({ userId }).lean();
  if (!stats) return null; // first 24h, nightly cron hasn't run yet — agent's prompt handles null gracefully

  const { score, breakdown } = computeCareerScore(stats);

  return {
    careerScore: score,
    breakdown,
    profileCompletion: stats.profileCompletion,
    skillsVerified: stats.skillsVerified,
    resumeScore: stats.resumeScore,
    learningHours: stats.learningHours,
    jobsApplied: stats.jobsApplied,
    mentorshipSessions: stats.mentorshipSessions,
    eventsAttended: stats.eventsAttended
  };
});
