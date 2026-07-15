// backend/src/modules/recommendation/domains/learning/learning.scoreWeights.js
// New domain — recommends LearningResource docs to close the exact
// skill gaps job recommendations already surfaced (skillBreakdown.
// requiredSkills.missing), so "apply to this job" and "learn this to
// qualify" reuse the same skill-overlap math instead of two systems
// disagreeing about what the candidate is missing.

const { assertWeightsSumTo100 } = require("../../core/scoring.engine");

const SCORE_WEIGHTS = Object.freeze({
  // Overlap between resource.tags and the candidate's currently-missing
  // skills (gathered from recent job match attempts) — the single
  // strongest signal: "this resource teaches something you actually lack".
  skillGapMatch: 45,
  // Overlap between resource.tags and candidate.mergedSkills/careerGoal —
  // resources that reinforce/deepen what they're already building toward.
  careerRelevance: 20,
  // Same department + semester as candidate's Profile — academic
  // resources should default to "your own coursework" first.
  academicFit: 15,
  // ratingAverage/ratingCount + verification status — quality signal so
  // a barely-touched unverified upload doesn't outrank a well-reviewed one.
  qualitySignal: 12,
  // viewCount/downloadCount/bookmarkCount, log-scaled — mild popularity
  // boost, deliberately the smallest weight so it can't dominate relevance.
  popularity: 8
});

assertWeightsSumTo100(SCORE_WEIGHTS, "learning.SCORE_WEIGHTS");

// Below this, a resource still shows up in normal subject browsing but
// not in "Recommended For You".
const RECOMMENDATION_MIN_SCORE = 40;

const STRONG_MATCH_SCORE = 70;

// Rating not yet established (ratingCount === 0) — neutral, same
// philosophy as mentor.RATING_NOT_ESTABLISHED_SCORE: don't punish a
// genuinely good but freshly-uploaded resource down to 0.
const RATING_NOT_ESTABLISHED_SCORE = 55;

// Popularity normalization ceiling — a resource with this many combined
// engagement actions (views+downloads+bookmarks) is treated as "fully
// popular" (100%); this is intentionally a soft, tunable number, not a
// hard cap on the counts themselves.
const POPULARITY_ENGAGEMENT_CAP = 150;

const MATCH_LABELS = Object.freeze([
  { min: 80, label: "Excellent Match" },
  { min: STRONG_MATCH_SCORE, label: "Strong Match" },
  { min: RECOMMENDATION_MIN_SCORE, label: "Good Match" },
  { min: 15, label: "Partial Match" },
  { min: 0, label: "Weak Match" }
]);

// Safety cap mirroring job.RECOMMENDATION_SCAN_LIMIT — how many
// published resources get scored per recommendation request.
const RECOMMENDATION_SCAN_LIMIT = 200;

module.exports = {
  SCORE_WEIGHTS,
  RECOMMENDATION_MIN_SCORE,
  STRONG_MATCH_SCORE,
  RATING_NOT_ESTABLISHED_SCORE,
  POPULARITY_ENGAGEMENT_CAP,
  MATCH_LABELS,
  RECOMMENDATION_SCAN_LIMIT
};