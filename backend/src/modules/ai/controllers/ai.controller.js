// backend/src/modules/ai/controllers/ai.controller.js
//
// UPDATED (Phase 3): 3 real agent controllers add kiye —
// careerAssistantController, resumeReviewController, searchIntentController.
// Sab getSuggestion() ke through jaate hain, koi Python call yahan
// directly nahi hoti — orchestrator hi single entry point hai.
//
// UPDATED (Analytics wiring): careerInsightController add kiya — same
// getSuggestion() pattern, no body needed (userStatistics context is
// pulled server-side, same as resumeReviewController's resume context).
const { getSuggestion } = require("../orchestrator/aiOrchestrator");
const sendResponse = require("../../../shared/response/sendResponse");
const asyncHandler = require("../../../shared/utils/asyncHandler");
const logger = require("../../../shared/logger/logger");

// TEMPORARY — Phase 1 wiring test only. Kept for quick health-check
// sanity, not used by frontend.
const testDummyController = asyncHandler(async (req, res) => {
  const result = await getSuggestion("dummy", req.user.id);
  logger.info("AI dummy test hit");
  return sendResponse(res, { statusCode: 200, message: "AI dummy test", data: result });
});

// POST /ai/career-assistant — body: { question?: string }
// requiredContextKeys: ["profile", "resume"] (see agentConfig.js)
const careerAssistantController = asyncHandler(async (req, res) => {
  const result = await getSuggestion("career_assistant", req.user.id, {
    question: req.body.question
  });
  logger.info("Career assistant agent hit", { userId: req.user.id, source: result.source });
  return sendResponse(res, { statusCode: 200, message: "Career assistant response", data: result });
});

// POST /ai/resume-review — no body needed, resume pulled from context
// requiredContextKeys: ["resume"]
const resumeReviewController = asyncHandler(async (req, res) => {
  const result = await getSuggestion("resume_review", req.user.id);
  logger.info("Resume review agent hit", { userId: req.user.id, source: result.source });
  return sendResponse(res, { statusCode: 200, message: "Resume review response", data: result });
});

// POST /ai/search-intent — body: { query: string }
// requiredContextKeys: [] (stateless, no profile/resume needed)
const searchIntentController = asyncHandler(async (req, res) => {
  const result = await getSuggestion("search_intent", req.user.id, {
    query: req.body.query
  });
  logger.info("Search intent agent hit", { userId: req.user.id, source: result.source });
  return sendResponse(res, { statusCode: 200, message: "Search intent response", data: result });
});

// GET /ai/career-insight — no body needed, userStatistics pulled from
// context (modules/analytics/ai/userStatisticsContextProvider.js).
// requiredContextKeys: ["userStatistics"]
const careerInsightController = asyncHandler(async (req, res) => {
  const result = await getSuggestion("career_insight", req.user.id);
  logger.info("Career insight agent hit", { userId: req.user.id, source: result.source });
  return sendResponse(res, { statusCode: 200, message: "Career insight response", data: result });
});

module.exports = {
  testDummyController,
  careerAssistantController,
  resumeReviewController,
  searchIntentController,
  careerInsightController
};
