// backend/src/modules/analytics/ai/careerInsightFallback.js
//
// Same shape as jobFallback.js: if the AI service is unreachable, the
// student still sees their real, already-computed Career Score — they
// just don't get the narrated summary/nextActions. Numbers are never
// blocked by an AI outage, only the commentary is.

const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");

registerFallback("career_insight", async (userId, context) => ({
  summary: null,
  strengths: [],
  gaps: [],
  nextActions: [],
  careerScore: context.userStatistics?.careerScore ?? null,
  breakdown: context.userStatistics?.breakdown ?? null,
  note: "AI insight unavailable, showing computed Career Score only"
}));
