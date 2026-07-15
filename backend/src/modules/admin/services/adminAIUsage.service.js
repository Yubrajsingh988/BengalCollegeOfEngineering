// backend/src/modules/admin/services/adminAIUsage.service.js
//
// Read-only aggregations over AIUsageLog — same "read-only analytics is
// acceptable in this module" exception as adminDashboard.service.js.
// All queries use the compound indexes on AIUsageLog (agentName+source,
// createdAt+agentName) so none of these do a full collection scan.

const AIUsageLog = require("../models/AIUsageLog");

// Default window: last 7 days. Callers can pass `windowHours` to narrow.
const getAIUsageStats = async ({ windowHours = 168 } = {}) => {
  const since = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  // 1. Total calls + source breakdown (ai vs fallback)
  const [totals, perAgent] = await Promise.all([
    AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: "$source",
          count: { $sum: 1 },
          avgLatencyMs: { $avg: "$latencyMs" }
        }
      }
    ]),
    // 2. Per-agent breakdown: count + fallback count + avg latency
    AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { agentName: "$agentName", source: "$source" },
          count: { $sum: 1 },
          avgLatencyMs: { $avg: "$latencyMs" }
        }
      },
      { $sort: { "_id.agentName": 1, "_id.source": 1 } }
    ])
  ]);

  // Roll up totals into a simple shape
  let totalCalls = 0;
  let totalAI = 0;
  let totalFallback = 0;
  let avgLatencyAI = null;
  let avgLatencyFallback = null;

  totals.forEach(({ _id, count, avgLatencyMs }) => {
    totalCalls += count;
    if (_id === "ai") { totalAI = count; avgLatencyAI = Math.round(avgLatencyMs || 0); }
    if (_id === "fallback") { totalFallback = count; avgLatencyFallback = Math.round(avgLatencyMs || 0); }
  });

  const fallbackRate = totalCalls > 0
    ? parseFloat(((totalFallback / totalCalls) * 100).toFixed(1))
    : 0;

  // Roll up per-agent rows into a cleaner map
  const agentMap = {};
  perAgent.forEach(({ _id, count, avgLatencyMs }) => {
    const { agentName, source } = _id;
    if (!agentMap[agentName]) {
      agentMap[agentName] = { agentName, totalCalls: 0, aiCalls: 0, fallbackCalls: 0, avgLatencyMs: null };
    }
    agentMap[agentName].totalCalls += count;
    if (source === "ai") {
      agentMap[agentName].aiCalls = count;
      agentMap[agentName].avgLatencyMs = Math.round(avgLatencyMs || 0);
    }
    if (source === "fallback") {
      agentMap[agentName].fallbackCalls = count;
    }
  });

  const byAgent = Object.values(agentMap).sort((a, b) => b.totalCalls - a.totalCalls);

  return {
    windowHours,
    since,
    totalCalls,
    totalAI,
    totalFallback,
    fallbackRatePct: fallbackRate,
    avgLatencyMs: { ai: avgLatencyAI, fallback: avgLatencyFallback },
    byAgent
  };
};

module.exports = { getAIUsageStats };
