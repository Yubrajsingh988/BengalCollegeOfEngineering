// backend/src/modules/recommendation/domains/job/job.scoreWeights.js
//
// Phase 4 upgrade: weights are now override-able at runtime (by
// recommendationWeightReview.cron.js) WITHOUT a code deploy. The pattern
// mirrors recommendationCache.service.js's in-memory approach — no Redis/
// DB round-trip on the hot path (every recommendation request reads
// getScoreWeights() synchronously), just an in-memory value that a
// background job can update. DEFAULT_SCORE_WEIGHTS below is the
// boot-validated fallback and is NEVER mutated — an override always
// starts from a fresh copy and is re-validated before it can replace the
// active weights.

const { assertWeightsSumTo100 } = require("../../core/scoring.engine");

const DEFAULT_SCORE_WEIGHTS = Object.freeze({
  requiredSkills: 32,
  preferredSkills: 8,
  resume: 10,
  projects: 12,
  experience: 8,
  education: 8,
  careerGoalAlignment: 12,
  activityScore: 10
});

assertWeightsSumTo100(DEFAULT_SCORE_WEIGHTS, "job.DEFAULT_SCORE_WEIGHTS");

let activeWeights = DEFAULT_SCORE_WEIGHTS;
let activeWeightsMeta = { source: "default", updatedAt: null };

// What every scoring call site should use — NOT SCORE_WEIGHTS directly
// (that export is kept below only for backward compatibility / boot-time
// visibility, and always equals DEFAULT_SCORE_WEIGHTS, never the override).
const getScoreWeights = () => activeWeights;
const getScoreWeightsMeta = () => activeWeightsMeta;

// Called by recommendationWeightReview.cron.js after computing tuned
// weights from RecommendationInsights data. Re-validates sum-to-100
// itself — an invalid candidate throws and the override is REJECTED,
// activeWeights stays whatever it was before. This must never be able to
// leave the system in a state where weighted scoring silently breaks.
const setScoreWeightsOverride = (candidateWeights, source = "cron-auto-tune") => {
  const merged = Object.freeze({ ...DEFAULT_SCORE_WEIGHTS, ...candidateWeights });
  assertWeightsSumTo100(merged, `job.SCORE_WEIGHTS override (${source})`);
  activeWeights = merged;
  activeWeightsMeta = { source, updatedAt: new Date() };
  return activeWeights;
};

const resetScoreWeightsToDefault = () => {
  activeWeights = DEFAULT_SCORE_WEIGHTS;
  activeWeightsMeta = { source: "default", updatedAt: new Date() };
  return activeWeights;
};

// Is threshold se neeche score wali jobs "recommended" list me nahi
// dikhengi (eligible hone ke bawajood) — sirf noise filter karta hai
const RECOMMENDATION_MIN_SCORE = 50;

// Isse upar match ko "Strong Match" label milta hai
const STRONG_MATCH_SCORE = 75;

// Jab tak profile itna complete na ho, recommendations unlock nahi hongi.
const MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION = 60;

// Agar job ko koi minimum experience nahi chahiye, to experience category
// full marks deta hai
const EXPERIENCE_NOT_REQUIRED_SCORE = 100;

// Career goal "not specified" ke liye neutral score — na 0 na 100
const CAREER_GOAL_NOT_SPECIFIED_SCORE = 60;

// activityStats snapshot missing hone par ka neutral-low fallback
const ACTIVITY_STATS_MISSING_SCORE = 50;

const MATCH_LABELS = Object.freeze([
  { min: 85, label: "Excellent Match" },
  { min: STRONG_MATCH_SCORE, label: "Strong Match" },
  { min: RECOMMENDATION_MIN_SCORE, label: "Good Match" },
  { min: 25, label: "Partial Match" },
  { min: 0, label: "Weak Match" }
]);

// Safety cap on how many approved jobs get scanned per recommendation
// request.
const RECOMMENDATION_SCAN_LIMIT = 300;

module.exports = {
  // Kept for anything that still reads SCORE_WEIGHTS as a static import —
  // this is always the boot-validated default, never the live override.
  SCORE_WEIGHTS: DEFAULT_SCORE_WEIGHTS,
  DEFAULT_SCORE_WEIGHTS,
  getScoreWeights,
  getScoreWeightsMeta,
  setScoreWeightsOverride,
  resetScoreWeightsToDefault,
  RECOMMENDATION_MIN_SCORE,
  STRONG_MATCH_SCORE,
  MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION,
  EXPERIENCE_NOT_REQUIRED_SCORE,
  CAREER_GOAL_NOT_SPECIFIED_SCORE,
  ACTIVITY_STATS_MISSING_SCORE,
  MATCH_LABELS,
  RECOMMENDATION_SCAN_LIMIT
};