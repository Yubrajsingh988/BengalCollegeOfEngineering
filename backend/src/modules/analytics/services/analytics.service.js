// backend/src/modules/analytics/services/analytics.service.js
//
// The ONLY file allowed to write to AnalyticsEvent. notification.listener.js
// and the 3 silent-engagement hook points (resourceEngagement, feedView,
// search) call track() — they never import the AnalyticsEvent model
// directly. This one level of indirection is what makes a future backend
// swap (Kafka, RabbitMQ, Redis Streams, ClickHouse, BigQuery) a change to
// this file alone; nothing upstream needs to know or care.
//
// Fire-and-forget by design, same discipline as AIUsageLog's write in
// aiOrchestrator.js: never awaited by the caller's critical path, never
// lets a write failure surface to the user, only logged.

const AnalyticsEvent = require("../models/AnalyticsEvent");
const logger = require("../../../shared/logger/logger");

/**
 * @param {Object} params
 * @param {string} params.event       Dot-namespaced event name, e.g. "job.application.received"
 * @param {string} params.actorId     ObjectId (string or ObjectId) of who performed the action — required
 * @param {string} [params.targetId]  ObjectId of what it happened to — optional
 * @param {string} [params.targetType] e.g. "job" | "resource" | "mentor"
 * @param {string} [params.role]      Actor's role at write time
 * @param {Object} [params.metadata]  Event-specific extra data — never message content, never raw PII
 */
const track = async ({ event, actorId, targetId = null, targetType = null, role = null, metadata = {} }) => {
  try {
    if (!event || !actorId) {
      logger.warn("analytics.track called without required fields", { event, actorId });
      return;
    }

    await AnalyticsEvent.create({
      event,
      module: event.split(".")[0],
      actorId,
      targetId,
      targetType,
      role,
      metadata
    });
  } catch (error) {
    // Never throw — a broken analytics write must never break the real
    // action (job apply, resource download, etc.) that triggered it.
    logger.error("analytics.track failed", { event, actorId, error: error.message });
  }
};

module.exports = { track };
