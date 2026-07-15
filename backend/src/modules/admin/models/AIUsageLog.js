// backend/src/modules/admin/models/AIUsageLog.js
//
// Fire-and-forget usage log written by aiOrchestrator.js after every
// getSuggestion() call. Never blocks the response — .catch(silently) in
// the orchestrator keeps it invisible to the caller on failure.
//
// Design choices:
// - No ref: true on userId — this is an observability log, not a
//   relational join. Keeping it as a plain ObjectId avoids a User.populate()
//   on every dashboard query.
// - No auto-delete TTL index by default — admin can run a manual cleanup.
//   Add a TTL index here later if the collection grows too large.
// - `createdAt` NOT `timestamps: true` — we set createdAt manually because
//   Mongoose timestamps also adds updatedAt which wastes space on a write-
//   once, read-many collection.

const mongoose = require("mongoose");

const aiUsageLogSchema = new mongoose.Schema(
  {
    agentName: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    source: {
      type: String,
      enum: ["ai", "fallback"],
      required: true,
      index: true
    },
    latencyMs: {
      type: Number,
      default: null
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { versionKey: false, timestamps: false }
);

// Compound index to power the per-agent breakdown query efficiently:
// db.aiusagelogs.aggregate([{$group: {_id: {agentName, source}, count: {$sum:1}}}])
// Without this, Mongo does a full collection scan for the grouping stage.
aiUsageLogSchema.index({ agentName: 1, source: 1 });

// Supports "last N hours / N days" window queries from the admin widget.
aiUsageLogSchema.index({ createdAt: -1, agentName: 1 });

module.exports = mongoose.model("AIUsageLog", aiUsageLogSchema);
