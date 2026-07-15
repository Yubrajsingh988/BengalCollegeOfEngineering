// backend/src/modules/communities/ai/communityFallback.js
//
// Fallback for "community_recommend" agent — returns community IDs
// already in context, ordered by memberCount descending (already the
// DB sort order from the context provider), with a note that AI ranking
// is unavailable.

const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");

registerFallback("community_recommend", async (userId, context) => ({
  recommendedCommunityIds: (context.communities?.communities ?? []).map((c) => c.id),
  note: "AI ranking unavailable, showing communities by member count"
}));
