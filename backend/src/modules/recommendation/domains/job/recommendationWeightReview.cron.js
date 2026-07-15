// backend/src/modules/recommendation/domains/job/recommendationWeightReview.cron.js
//
// Same shape as jobs/nightlyAggregation.cron.js — self-contained scheduler
// function, own try/catch, exported for bootstrap.js to call once.
//
// Two modes, gated by an env flag on purpose:
//   - Reporting (always on): logs the apply-rate-by-score-bucket report
//     weekly. Safe, side-effect-free, useful from week one.
//   - Auto-tune (opt-in via RECOMMENDATION_AUTO_TUNE_ENABLED=true): nudges
//     job.scoreWeights.js's careerGoalAlignment weight up/down by a small,
//     fixed step based on whether apply-rate correlates with score the
//     way it should (higher score bucket -> higher apply-rate). This is
//     deliberately NOT a full ML re-ranker — just a conservative,
//     bounded, reversible nudge — and stays off by default until there's
//     enough real traffic to trust the signal (see MIN_SAMPLE_SIZE below).

const cron = require("node-cron");
const { buildApplyRateByScoreBucket } = require("../../services/recommendationInsights.service");
const { setScoreWeightsOverride, getScoreWeights, DEFAULT_SCORE_WEIGHTS } = require("./job.scoreWeights");
const logger = require("../../../../shared/logger/logger");

// Below this many shown-pairs in the report window, the sample is too
// small to trust for any weight adjustment — report only, never tune.
const MIN_SAMPLE_SIZE = 200;

// How much a single weekly run is allowed to shift one weight by. Small
// on purpose — this compounds slowly over many weeks rather than
// over-reacting to one noisy week.
const MAX_WEEKLY_ADJUSTMENT = 2;

const isMonotonicallyIncreasing = (buckets) => {
  // buckets are ordered highest-min-score first (see SCORE_BUCKETS in the
  // insights service) — a healthy scoring model should show apply-rate
  // decreasing as we walk DOWN through buckets, i.e. increasing as score
  // goes up. Buckets with a null applyRatePercent (no data) are skipped.
  const rates = buckets.map((b) => b.applyRatePercent).filter((rate) => rate !== null);
  for (let i = 1; i < rates.length; i += 1) {
    if (rates[i] > rates[i - 1]) return false; // lower-score bucket out-applying a higher one
  }
  return true;
};

// Very deliberately conservative: only ever nudges careerGoalAlignment,
// the newest/least-proven dimension (Phase 1 addition), and only in the
// direction the report supports. requiredSkills and other established
// dimensions are never auto-tuned — a wrong nudge there would have much
// bigger blast radius.
const proposeWeightAdjustment = (report) => {
  if (report.totalShownPairs < MIN_SAMPLE_SIZE) {
    return { adjusted: false, reason: `sample size ${report.totalShownPairs} below minimum ${MIN_SAMPLE_SIZE}` };
  }

  const current = getScoreWeights();
  const healthy = isMonotonicallyIncreasing(report.buckets);

  if (healthy) {
    // Model is already behaving as expected — nothing to correct.
    return { adjusted: false, reason: "apply-rate already increases with score; no adjustment needed" };
  }

  // Unhealthy signal: pull a small amount of weight FROM careerGoalAlignment
  // back TOWARD requiredSkills (the most established, highest-confidence
  // dimension) — a cautious default direction when something's off,
  // rather than guessing which way to push.
  const step = Math.min(MAX_WEEKLY_ADJUSTMENT, current.careerGoalAlignment - DEFAULT_SCORE_WEIGHTS.careerGoalAlignment + MAX_WEEKLY_ADJUSTMENT);
  if (step <= 0) {
    return { adjusted: false, reason: "careerGoalAlignment already at or below default; not reducing further" };
  }

  const proposed = {
    ...current,
    careerGoalAlignment: current.careerGoalAlignment - step,
    requiredSkills: current.requiredSkills + step
  };

  return { adjusted: true, proposed, step };
};

const runWeightReview = async () => {
  const report = await buildApplyRateByScoreBucket({ sinceDays: 7 });
  if (!report) return; // already logged by the insights service itself

  const autoTuneEnabled = process.env.RECOMMENDATION_AUTO_TUNE_ENABLED === "true";

  if (!autoTuneEnabled) {
    logger.info("Recommendation weight review: report-only (auto-tune disabled)", { module: "Analytics" });
    return;
  }

  const decision = proposeWeightAdjustment(report);

  if (!decision.adjusted) {
    logger.info("Recommendation weight review: no adjustment applied", { module: "Analytics", reason: decision.reason });
    return;
  }

  try {
    const applied = setScoreWeightsOverride(decision.proposed, "weekly-auto-tune");
    logger.info("Recommendation weight review: weights adjusted", {
      module: "Analytics",
      step: decision.step,
      newWeights: applied
    });
  } catch (error) {
    // setScoreWeightsOverride's own assertWeightsSumTo100 rejected this —
    // must never crash the cron or leave weights partially applied.
    logger.error("Recommendation weight review: proposed weights rejected", { module: "Analytics", error: error.message });
  }
};

const scheduleRecommendationWeightReviewCron = () => {
  const runSafely = async () => {
    try {
      await runWeightReview();
    } catch (error) {
      logger.error("Recommendation weight review cron failed", { module: "Analytics", error: error.message });
    }
  };

  // Monday 3 AM weekly — after nightlyAggregation.cron.js's daily 2 AM run,
  // gives a full week of AnalyticsEvent data to review at once rather than
  // reacting to daily noise.
  cron.schedule("0 3 * * 1", runSafely);
  logger.success("Recommendation Weight Review Cron Scheduled");
};

module.exports = { scheduleRecommendationWeightReviewCron, runWeightReview };