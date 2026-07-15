const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");

registerFallback("mentor_match", async (userId, context) => ({
  mentors: context.mentors?.mentors ?? [],
  note: "Ranked by rating/domain filter only, no AI ranking"
}));