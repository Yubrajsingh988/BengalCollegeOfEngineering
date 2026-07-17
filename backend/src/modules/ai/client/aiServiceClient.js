// backend/src/modules/ai/client/aiServiceClient.js
const { env } = require("../../../../config");
const logger = require("../../../shared/logger/logger");

const callAIService = async (endpoint, payload) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.ai.timeoutMs);

  try {
    const response = await fetch(`${env.ai.serviceUrl}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-api-key": env.ai.internalKey
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!response.ok) throw new Error(`AI service responded ${response.status}`);
    const data = await response.json();
    if (data?.success === false) {
      throw new Error(`AI service provider failed for agent ${data.agent || "unknown"}`);
    }
    return { success: true, data };
  } catch (error) {
    logger.error("AI service call failed", {
      endpoint,
      timeoutMs: env.ai.timeoutMs,
      error: error.message
    });
    return { success: false, error: error.message };
  } finally {
    clearTimeout(timeout);
  }
};

module.exports = { callAIService };
