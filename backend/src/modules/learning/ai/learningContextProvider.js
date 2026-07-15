// backend/src/modules/learning/ai/learningContextProvider.js
const { registerContextProvider } = require("../../ai/context/providerRegistry");
const { getContinueLearning } = require("../services/learningProgress.service");

registerContextProvider("learning", async (userId) => {
  const continueList = await getContinueLearning(userId, { limit: 10 });
  return {
    continueList,
    continueCount: continueList.length
  };
});