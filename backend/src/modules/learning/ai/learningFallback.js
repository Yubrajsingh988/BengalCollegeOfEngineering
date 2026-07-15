const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");

registerFallback("learning_path", async (userId, context) => ({
  resources: context.learning?.continueList ?? [],
  note: "Showing continue-learning list without AI roadmap"
}));