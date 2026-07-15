// backend/src/modules/recommendation/core/scoring.engine.js
// Domain-agnostic scoring primitives. NOTHING in this file knows what a
// "job" or a "mentor" is — it only knows how to combine already-computed
// 0-100 category scores into one weighted final score, and how to turn
// that final score into a human label. Every domain (job/mentor/learning/
// ...) imports from here instead of re-implementing the same math, so a
// bug fix or a rounding-policy change happens in exactly one place.

const clampPercentage = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(100, Math.max(0, number));
};

// Fails fast at module-load time (boot time) if a domain's weights don't
// sum to 100 — same guarantee the old constants/scoreWeights.js gave,
// just reusable across every domain instead of duplicated per-file.
const assertWeightsSumTo100 = (weights, label = "SCORE_WEIGHTS") => {
  const total = Object.values(weights).reduce((sum, weight) => sum + Number(weight || 0), 0);
  if (total !== 100) {
    throw new Error(`${label} must sum to 100, currently sums to ${total}`);
  }
  return true;
};

// categoryScores: { key: 0-100, ... }, weights: { key: percent, ... }
// Keys are driven by `weights` (not `categoryScores`) so a domain that
// forgets to compute one category fails loudly via clampPercentage(undefined)
// -> 0, rather than silently skipping it out of the weighted sum.
const calculateWeightedScore = (categoryScores = {}, weights) => {
  const weightedSum = Object.keys(weights).reduce((sum, key) => {
    const score = clampPercentage(categoryScores[key]);
    const weight = weights[key];
    return sum + (score * weight) / 100;
  }, 0);

  return Math.round(weightedSum);
};

// matchLabels: [{ min, label }, ...] sorted descending by `min` — each
// domain owns its own thresholds (job vs mentor cutoffs can differ) but
// the lookup logic itself is identical everywhere.
const getMatchLabel = (finalScore, matchLabels) => {
  const score = clampPercentage(finalScore);
  const found = matchLabels.find((entry) => score >= entry.min);
  return found ? found.label : matchLabels[matchLabels.length - 1]?.label || "Weak Match";
};

module.exports = {
  clampPercentage,
  assertWeightsSumTo100,
  calculateWeightedScore,
  getMatchLabel
};