// backend/src/modules/ai/routes/ai.routes.js
//
// UPDATED (Phase 3): 3 real agent routes mounted, validateAskAgent se
// gated jahan body me question/query aata hai. resume-review ko body
// validation nahi chahiye (resume context se hi aata hai).
//
// UPDATED (Phase 1 hardening): aiLimiter added to every real agent route.
// Order is deliberate — authMiddleware first (must know WHO is calling
// before throttling them), then aiLimiter (per-user/IP throttle on an
// authenticated request), then body validation last.
//
// UPDATED (Analytics wiring): career-insight route added. POST, not GET
// — kept consistent with resume-review (no body needed, but still POST,
// since every real agent route in this router follows that convention;
// only /test uses GET, and that's the Phase 1 wiring-check exception).
const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../../../shared/middlewares/auth.middleware");
const { aiLimiter } = require("../../../shared/security/rateLimiters");
const { validateAskAgent } = require("../validators/ai.validators");
const {
  testDummyController,
  careerAssistantController,
  resumeReviewController,
  searchIntentController,
  careerInsightController
} = require("../controllers/ai.controller");

router.get("/test", authMiddleware, aiLimiter, testDummyController);

router.post("/career-assistant", authMiddleware, aiLimiter, validateAskAgent, careerAssistantController);
router.post("/resume-review", authMiddleware, aiLimiter, resumeReviewController);
router.post("/search-intent", authMiddleware, aiLimiter, validateAskAgent, searchIntentController);
router.post("/career-insight", authMiddleware, aiLimiter, careerInsightController);

module.exports = router;
