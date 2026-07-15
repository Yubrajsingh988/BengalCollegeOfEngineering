// backend/src/modules/recommendation/services/recommendationInsights.service.js
//
// Reads AnalyticsEvent (populated since Phase 0 by job.recommender.js's
// track() calls) to answer: "of the jobs we scored highly, how many did
// candidates actually apply to?" — the ground-truth signal Phase 4's
// weight-tuning needs. This file only READS and aggregates; it never
// writes to job.scoreWeights.js directly (that's recommendationWeightReview
// .cron.js's job) — keeping "measure" and "act" as separate, independently
// testable steps.

const AnalyticsEvent = require("../../analytics/models/AnalyticsEvent");
const EVENTS = require("../../../shared/events/eventNames");
const logger = require("../../../shared/logger/logger");

// Same bucket boundaries as job.scoreWeights.js's MATCH_LABELS, so a
// report bucket lines up with the label a candidate actually saw
// ("Strong Match" bucket's apply-rate, not an arbitrary re-slicing).
const SCORE_BUCKETS = [
  { min: 85, label: "Excellent Match (85-100)" },
  { min: 75, label: "Strong Match (75-84)" },
  { min: 50, label: "Good Match (50-74)" },
  { min: 25, label: "Partial Match (25-49)" },
  { min: 0, label: "Weak Match (0-24)" }
];

const bucketForScore = (score) => {
  const found = SCORE_BUCKETS.find((bucket) => score >= bucket.min);
  return found ? found.label : SCORE_BUCKETS[SCORE_BUCKETS.length - 1].label;
};

// One row per (actorId, targetId) pair, keeping only the MOST RECENT
// "list" shown-event's score — a candidate re-fetching their
// recommendation list across days would otherwise count the same
// job-shown multiple times at possibly-different scores (profile changes
// shift scores over time; we want "what score did they last see").
const loadLatestShownScores = async (sinceDate) => {
  return AnalyticsEvent.aggregate([
    {
      $match: {
        event: EVENTS.RECOMMENDATION_NEW_JOB_MATCH,
        "metadata.context": "list",
        targetType: "job",
        createdAt: { $gte: sinceDate }
      }
    },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { actorId: "$actorId", targetId: "$targetId" },
        finalScore: { $first: "$metadata.finalScore" },
        lastShownAt: { $first: "$createdAt" }
      }
    }
  ]);
};

// Set of (actorId, targetId) pairs where the candidate actually applied.
// ASSUMPTION (documented, verify before relying on this in production):
// JOB_APPLICATION_RECEIVED is tracked with actorId = applicant userId and
// targetId = job _id, matching the convention every other job.* event in
// this file follows. If the jobs module tracks this event differently,
// this join silently returns an empty set rather than throwing — check
// modules/jobs's application controller's track() call to confirm before
// trusting a 0% apply-rate report.
const loadAppliedPairs = async (sinceDate) => {
  const applications = await AnalyticsEvent.find({
    event: EVENTS.JOB_APPLICATION_RECEIVED,
    targetType: "job",
    createdAt: { $gte: sinceDate }
  })
    .select("actorId targetId")
    .lean();

  return new Set(applications.map((row) => `${row.actorId}:${row.targetId}`));
};

// Main report: for each score bucket, how many jobs were shown and what
// fraction were applied to. This is the "score-bucket 80-100 -> apply-rate
// 42%" table the Phase 3 roadmap called for.
const buildApplyRateByScoreBucket = async ({ sinceDays = 30 } = {}) => {
  const sinceDate = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000);

  const [shownRows, appliedPairs] = await Promise.all([
    loadLatestShownScores(sinceDate),
    loadAppliedPairs(sinceDate)
  ]);

  const bucketStats = new Map(SCORE_BUCKETS.map((bucket) => [bucket.label, { shown: 0, applied: 0 }]));

  shownRows.forEach((row) => {
    const score = Number(row.finalScore || 0);
    const bucketLabel = bucketForScore(score);
    const stats = bucketStats.get(bucketLabel);
    stats.shown += 1;

    const pairKey = `${row._id.actorId}:${row._id.targetId}`;
    if (appliedPairs.has(pairKey)) {
      stats.applied += 1;
    }
  });

  const buckets = SCORE_BUCKETS.map((bucket) => {
    const stats = bucketStats.get(bucket.label);
    const applyRate = stats.shown > 0 ? Math.round((stats.applied / stats.shown) * 1000) / 10 : null;
    return { bucket: bucket.label, minScore: bucket.min, shown: stats.shown, applied: stats.applied, applyRatePercent: applyRate };
  });

  return {
    generatedAt: new Date(),
    windowDays: sinceDays,
    totalShownPairs: shownRows.length,
    totalAppliedPairs: appliedPairs.size,
    buckets
  };
};

const logApplyRateReport = async (options) => {
  try {
    const report = await buildApplyRateByScoreBucket(options);
    logger.info("Recommendation apply-rate report", {
      module: "Analytics",
      windowDays: report.windowDays,
      totalShownPairs: report.totalShownPairs,
      buckets: report.buckets
    });
    return report;
  } catch (error) {
    logger.error("Recommendation apply-rate report failed", { module: "Analytics", error: error.message });
    return null;
  }
};

module.exports = {
  buildApplyRateByScoreBucket,
  logApplyRateReport
};