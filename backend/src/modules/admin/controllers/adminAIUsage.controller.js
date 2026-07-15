// backend/src/modules/admin/controllers/adminAIUsage.controller.js
//
// GET /admin/dashboard/ai-usage?windowHours=168
// Thin controller — same shape as adminDashboard.controller.js.
// Defaults to 7-day (168h) window; override via ?windowHours=24 for
// a 24h view or ?windowHours=720 for a 30-day view.

const adminAIUsageService = require("../services/adminAIUsage.service");
const sendResponse = require("../../../shared/response/sendResponse");
const asyncHandler = require("../../../shared/utils/asyncHandler");

const getAIUsageController = asyncHandler(async (req, res) => {
  const windowHours = req.query.windowHours
    ? Math.min(Number(req.query.windowHours) || 168, 8760) // cap at 1 year
    : 168;

  const data = await adminAIUsageService.getAIUsageStats({ windowHours });
  return sendResponse(res, { success: true, message: "AI usage stats fetched", data });
});

module.exports = { getAIUsageController };
