// backend/src/modules/feed/ai/feedSpamContextProvider.js
//
// requiredContextKeys entry: "feedPost" (see agentConfig.js).
// Unlike other context providers, this one's "context" is NOT user-centric
// profile data — it's the post content to be moderated. Content is passed
// in via contextParams.content (from the call site in feedPost.service.js),
// not fetched from DB. The AI doesn't need to know who the user is to decide
// if a post is spam.

const { registerContextProvider } = require("../../ai/context/providerRegistry");

registerContextProvider("feedPost", async (userId, contextParams = {}) => ({
  content: contextParams.content || "",
  userId: userId
}));
