// backend/src/modules/analytics/services/careerScore.service.js
//
// Career Score is ALWAYS derived at read time — it is intentionally not a
// field on UserStatistics or anywhere else. If careerScore.config.js
// weights change tomorrow, every user's score is correct on their very
// next read, with zero backfill.

const { weights, caps } = require("../../../../config/careerScore.config");

const pct = (value, max) => Math.min(value / max, 1) * 100;

const computeCareerScore = (stats) => {
  if (!stats) return { score: 0, breakdown: {} };

  const breakdown = {
    profileCompletion: (stats.profileCompletion || 0) * (weights.profileCompletion / 100),
    skillsVerified: pct(stats.skillsVerified || 0, caps.skillsVerifiedMax) * (weights.skillsVerified / 100),
    resumeScore: (stats.resumeScore || 0) * (weights.resumeScore / 100),
    learningHours: pct(stats.learningHours || 0, caps.learningHoursMax) * (weights.learningHours / 100),
    jobsApplied: pct(stats.jobsApplied || 0, caps.jobsAppliedMax) * (weights.jobsApplied / 100),
    mentorshipSessions: pct(stats.mentorshipSessions || 0, caps.mentorshipSessionsMax) * (weights.mentorshipSessions / 100),
    eventsAttended: pct(stats.eventsAttended || 0, caps.eventsAttendedMax) * (weights.eventsAttended / 100)
  };

  const score = Math.round(Object.values(breakdown).reduce((sum, v) => sum + v, 0));

  // Defensive clamp — protects against a future caps/weights edit that
  // accidentally lets the sum exceed 100.
  const clampedScore = Math.max(0, Math.min(100, score));

  return {
    score: clampedScore,
    breakdown: Object.fromEntries(
      Object.entries(breakdown).map(([key, value]) => [key, Math.round(value * 10) / 10])
    )
  };
};

module.exports = { computeCareerScore };
