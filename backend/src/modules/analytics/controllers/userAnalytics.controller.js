// backend/src/modules/analytics/controllers/userAnalytics.controller.js
const UserStatistics = require("../models/UserStatistics");
const { computeCareerScore } = require("../services/careerScore.service");
const sendResponse = require("../../../shared/response/sendResponse");
const asyncHandler = require("../../../shared/utils/asyncHandler");

// GET /analytics/me — live read of the cached UserStatistics doc (cheap —
// nightly cron already did the expensive cross-model aggregation).
const getMyAnalyticsController = asyncHandler(async (req, res) => {
  const stats = await UserStatistics.findOne({ userId: req.user.id }).lean();

  if (!stats) {
    // First 24h after signup, before the first nightly cron run — return
    // a zeroed shape rather than a 404, so the frontend doesn't need a
    // special "no data yet" branch.
    return sendResponse(res, {
      success: true,
      message: "Statistics not yet computed — first nightly aggregation is pending",
      data: { careerScore: 0, breakdown: {}, stats: null }
    });
  }

  const { score, breakdown } = computeCareerScore(stats);

  return sendResponse(res, {
    success: true,
    message: "Analytics fetched",
    data: { careerScore: score, breakdown, stats, lastComputedAt: stats.lastComputedAt }
  });
});

module.exports = { getMyAnalyticsController };
