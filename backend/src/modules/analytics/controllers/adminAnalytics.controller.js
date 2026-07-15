// backend/src/modules/analytics/controllers/adminAnalytics.controller.js
//
// Deliberately separate from modules/admin/controllers/adminDashboard.controller.js.
// That controller answers "what is it right now" via live .countDocuments()
// and stays untouched. This controller answers "how did it change over
// time", which only AnalyticsEvent can serve.

const { getTrends } = require("../services/analyticsAggregation.service");
const sendResponse = require("../../../shared/response/sendResponse");
const asyncHandler = require("../../../shared/utils/asyncHandler");

// GET /admin/analytics/trends?days=30&module=jobs
const getTrendsController = asyncHandler(async (req, res) => {
  const { days, module } = req.query; // already validated + defaulted by validateTrendsQuery

  const data = await getTrends({ days, module });

  return sendResponse(res, {
    success: true,
    message: "Trends fetched",
    data: { days, module: module || "all", points: data }
  });
});

module.exports = { getTrendsController };
