// backend/src/modules/ai/context/aiContextBuilder.js
//
// buildContext() takes an optional 3rd param `contextParams` — per-request
// extras (jobId, domain, resourceId) that a provider needs but that don't
// belong to the user's persistent context. Forwarded as the 2nd arg to
// every provider. Phase 3 providers (profile/resume) only read `userId`
// and ignore the 2nd arg — fully backward compatible.
const { getRegisteredProviders } = require("./providerRegistry");
const logger = require("../../../shared/logger/logger");

const buildContext = async (userId, requiredKeys, contextParams = {}) => {
  const providers = getRegisteredProviders();
  const context = {};

  for (const key of requiredKeys) {
    if (!providers[key]) continue; // provider missing = module removed/never installed, no crash
    try {
      context[key] = await providers[key](userId, contextParams);
    } catch (error) {
      logger.error(`AI context provider "${key}" failed`, error);
    }
  }

  return context;
};

module.exports = { buildContext };