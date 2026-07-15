// backend/src/modules/ai/orchestrator/fallbackRegistry.js
const fallbacks = {};

const registerFallback = (agentName, fn) => {
  fallbacks[agentName] = fn;
};

const getFallback = async (agentName, userId, context) => {
  if (!fallbacks[agentName]) {
    return { message: "AI abhi unavailable hai, thodi der baad try karein." };
  }
  return fallbacks[agentName](userId, context);
};

module.exports = { registerFallback, getFallback };
