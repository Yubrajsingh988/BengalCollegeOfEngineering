// backend/src/modules/analytics/constants/analyticsEvents.constants.js
//
// Analytics does NOT maintain its own copy of event names. It re-exports
// shared/events/eventNames.js, which is already the documented canonical
// source (see that file's own header comment: "this file is the source
// of truth over the small NOTIFICATION_EVENTS objects... new event names
// get added going forward" here). notification.constants.js and analytics
// both read from the same list — one drift point instead of two.
//
// If an event exists in notification.constants.js but NOT in
// shared/events/eventNames.js yet, analytics.service.js still records it
// (track() takes a raw string, it doesn't validate against this list) —
// this file is for callers who want the named constants, not a gate.

const EVENTS = require("../../../shared/events/eventNames");

module.exports = EVENTS;
