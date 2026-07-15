// backend/src/modules/analytics/models/AnalyticsEvent.js
//
// Raw event log — one document per tracked action. Mirrors
// modules/admin/models/AIUsageLog.js conventions on purpose:
// - No `ref: true` on actorId/targetId — this is an observability log,
//   not a relational join. Avoids a .populate() on every trend query.
// - Manual `createdAt`, timestamps:false — write-once/read-many, no
//   need for updatedAt.
// - Compound indexes built for the two query shapes this collection
//   actually serves: (a) admin trend charts grouped by day/module,
//   (b) per-user history for career score recompute.
//
// Standardized shape (every module writes the same fields — this is
// what keeps analytics queryable as the event catalog grows past 45+):
//   event      "job.application.received"  (dot-namespaced, from eventNames.js)
//   module     "job"                        (event.split(".")[0])
//   actorId    who performed the action
//   targetId   what it happened to (nullable — e.g. login has no target)
//   targetType "job" | "resource" | "mentor" | null
//   role       actor's role at write time (student/faculty/mentor/admin)
//   metadata   event-specific extra fields only — never message content,
//              never PII beyond what's already in actorId/targetId

const mongoose = require("mongoose");

const analyticsEventSchema = new mongoose.Schema(
  {
    event: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    module: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    targetType: {
      type: String,
      default: null
    },
    role: {
      type: String,
      default: null
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { versionKey: false, timestamps: false }
);

// Admin trend queries: "give me a day-by-day count of job.* events for the
// last 30 days" — module + createdAt covers the group-by-day-and-module shape.
analyticsEventSchema.index({ module: 1, createdAt: -1 });

// Per-user history: career score recompute and "my activity timeline" reads.
analyticsEventSchema.index({ actorId: 1, createdAt: -1 });

// Exact-event trend lines (e.g. "job.application.received over time").
analyticsEventSchema.index({ event: 1, createdAt: -1 });

module.exports = mongoose.model("AnalyticsEvent", analyticsEventSchema);
