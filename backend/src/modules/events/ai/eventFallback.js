// backend/src/modules/events/ai/eventFallback.js
//
// Fallback for "event_recommend" agent — returns the upcoming events
// list already in context, ordered by soonest first, with a note that
// AI ranking is unavailable. Identical "pass through context data" shape
// as jobFallback.js, learningFallback.js, mentorFallback.js.

const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");

registerFallback("event_recommend", async (userId, context) => ({
  recommendedEventIds: (context.events?.upcomingEvents ?? []).map((e) => e.id),
  note: "AI ranking unavailable, showing upcoming events ordered by start date"
}));
