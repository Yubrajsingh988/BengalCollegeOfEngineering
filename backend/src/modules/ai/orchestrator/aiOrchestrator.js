// backend/src/modules/ai/orchestrator/aiOrchestrator.js
//
// getSuggestion(agentName, userId, extra, contextParams)
// - extra: forwarded into the Python payload (question/query). Unchanged from Phase 3.
// - contextParams: forwarded only to buildContext(), for providers that need
//   a per-request ID (jobId, domain, resourceId). Never sent to Python.
//
// UPDATED (AI Phase 5 — Usage Logging): fire-and-forget AIUsageLog.create()
// added at the end of getSuggestion(). Two design rules:
// 1. NOT awaited — the log write can never add latency to the real response.
// 2. .catch() swallows silently — a DB write failure on the log collection
//    must never crash or alter the AI response the caller already has.
const { buildContext } = require("../context/aiContextBuilder");
const { stripSensitive } = require("../context/validators");
const { callAIService } = require("../client/aiServiceClient");
const { getFallback } = require("./fallbackRegistry");
const agentConfig = require("../agentConfig");
const logger = require("../../../shared/logger/logger");
const AIUsageLog = require("../../admin/models/AIUsageLog");

const getSuggestion = async (agentName, userId, extra = {}, contextParams = {}) => {
  const config = agentConfig[agentName];
  if (!config) throw new Error(`Unknown AI agent: ${agentName}`);

  const startMs = Date.now();

  const rawContext = await buildContext(userId, config.requiredContextKeys, contextParams);
  const context = stripSensitive(rawContext);

  const result = await callAIService(config.endpoint, { userId, context, ...extra });

  let source;
  let response;

  if (result.success) {
    source = "ai";
    response = { source: "ai", fallback: false, ...result.data };
  } else {
    logger.warn(`AI agent "${agentName}" failed, using fallback`, { userId });
    const fallback = await getFallback(agentName, userId, context);
    source = "fallback";
    response = { source: "fallback", fallback: true, ...fallback };
  }

  // Fire-and-forget: never await, never let a DB error reach the caller.
  AIUsageLog.create({
    agentName,
    userId,
    source,
    latencyMs: Date.now() - startMs
  }).catch((err) => logger.error("AIUsageLog write failed", { agentName, error: err.message }));

  return response;
};

module.exports = { getSuggestion };