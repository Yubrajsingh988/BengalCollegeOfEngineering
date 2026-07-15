// backend/src/modules/communities/ai/communityContextProvider.js
//
// requiredContextKeys entry: "communities" (see agentConfig.js).
// Reads public active communities so the AI can recommend ones the
// user might want to join. Read-only access to Community model —
// same "read-only analytics" exception as adminDashboard.service.js.
//
// contextParams.category — optional filter, forwarded from the
// /communities/ai-recommend?category= query param.

const { registerContextProvider } = require("../../ai/context/providerRegistry");
const Community = require("../models/Community");
const { COMMUNITY_STATUS, VISIBILITY } = require("../constants/community.constants");

const normalizeLimit = (limit) => {
  const parsed = Number(limit);
  if (!Number.isFinite(parsed)) return 10;
  return Math.min(Math.max(Math.trunc(parsed), 1), 20);
};

registerContextProvider("communities", async (userId, contextParams = {}) => {
  const { category, limit = 10 } = contextParams;
  const safeLimit = normalizeLimit(limit);

  const filter = {
    status: COMMUNITY_STATUS.ACTIVE,
    visibility: VISIBILITY.PUBLIC
  };

  if (category) filter.category = category;

  const communities = await Community.find(filter)
    .select("name slug description category tags memberCount isVerified")
    .sort({ memberCount: -1 })
    .limit(safeLimit)
    .lean();

  return {
    communities: communities.map((c) => ({
      id: c._id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      category: c.category,
      tags: c.tags,
      memberCount: c.memberCount,
      isVerified: c.isVerified
    })),
    categoryFilter: category || null,
    count: communities.length
  };
});
