// backend/src/modules/notification/listeners/notification.listener.js
//
// UPDATED (Analytics wiring): every notify() call now also feeds
// analytics.track() — additive only, existing notification creation
// logic below is untouched. This single hook is what turns the 45+
// already-cataloged NOTIFICATION_EVENTS into analytics history, without
// touching the 28+ individual service files that call notify().
// analytics.track() is fire-and-forget internally (see its own file) —
// it never throws and is never awaited into this function's critical
// path, so a broken analytics write can never break a real notification.
const logger = require("../../../shared/logger/logger");
const notificationService = require("../services/notification.service");
const analytics = require("../../analytics/services/analytics.service"); // NEW
const {
  EVENT_METADATA,
  NOTIFICATION_EVENT_VALUES
} = require("../constants/notification.constants");

const interpolate = (template, data = {}) =>
  template.replace(/{{\s*(\w+)\s*}}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(data, key) ? String(data[key]) : match
  );

const notify = async (event, { userId, data, meta } = {}) => {
  try {
    if (!userId) {
      logger.warn(`[notification.listener] notify() called without userId for event "${event}"`);
      return null;
    }

    if (!NOTIFICATION_EVENT_VALUES.includes(event)) {
      logger.warn(`[notification.listener] Unknown notification event: "${event}"`);
      return null;
    }

    const metadata = EVENT_METADATA[event];
    if (!metadata) {
      logger.warn(`[notification.listener] No EVENT_METADATA registered for "${event}"`);
      return null;
    }

    const title = interpolate(metadata.titleTemplate, data);
    const body = interpolate(metadata.bodyTemplate, data);

    const notification = await notificationService.createNotification({
      userId,
      event,
      category: metadata.category,
      type: metadata.type,
      priority: metadata.priority,
      actionType: metadata.actionType,
      title,
      body,
      meta: meta || {}
    });

    // NEW — analytics hook. Not awaited-critical: track() swallows its
    // own errors and logs them, so this line can never turn a successful
    // notification into a failed notify() call.
    analytics.track({
      event,
      actorId: userId,
      metadata: meta || {},
      role: data?.role || null
    });

    logger.info(`[notification.listener] Notification created: ${event} → user ${userId}`);
    return notification;
  } catch (err) {
    logger.error(`[notification.listener] Failed to create notification for "${event}": ${err.message}`);
    return null;
  }
};

module.exports = { notify };
