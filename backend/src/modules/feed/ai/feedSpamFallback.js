// backend/src/modules/feed/ai/feedSpamFallback.js
//
// Fallback for "spam_check" agent — if AI is down we return APPROVED so
// content is never silently blocked just because the AI service is down.
// The rule-based inspectContent() in feedModeration.service.js already ran
// before the AI check and caught hard-banned terms; the AI check is a
// "soft confidence boost" layer, not a hard gate.

const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");

registerFallback("spam_check", async () => ({
  isSpam: false,
  confidence: 0,
  reason: "AI spam-check unavailable, rule-based check already passed"
}));
