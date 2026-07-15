const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");

registerFallback("job_match", async (userId, context) => ({
  finalScore: context.jobMatch?.finalScore ?? null,
  matchLabel: context.jobMatch?.matchLabel ?? null,
  skillBreakdown: context.jobMatch?.skillBreakdown ?? null,
  note: "AI explanation unavailable, showing computed match score only"
}));