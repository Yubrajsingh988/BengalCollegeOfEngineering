// backend/src/modules/recommendation/domains/mentor/mentor.scoreWeights.js
// New domain, same discipline as job.scoreWeights.js: one file owns all
// the tunable numbers, boot-time validated via the shared core engine.

const { assertWeightsSumTo100 } = require("../../core/scoring.engine");

const SCORE_WEIGHTS = Object.freeze({
  // Overlap between candidate's mergedSkills/careerGoal keywords and
  // MentorProfile.domains (EXPERTISE_DOMAINS enum)
  domainMatch: 40,
  // MentorProfile.rating (0-5 -> 0-100), reviewCount-weighted so a 5.0
  // from 1 review doesn't outrank a 4.6 from 40 reviews
  ratingScore: 25,
  // MentorProfile.yearsExperience, capped/normalized
  experienceScore: 15,
  // Has at least one open availability slot right now
  availabilityScore: 10,
  // Same college department/branch as candidate — soft signal, not a hard filter
  affinityScore: 10
});

assertWeightsSumTo100(SCORE_WEIGHTS, "mentor.SCORE_WEIGHTS");

// Below this, a mentor still shows up in search but not in "Recommended
// Mentors" — mirrors job.RECOMMENDATION_MIN_SCORE's role.
const RECOMMENDATION_MIN_SCORE = 45;

const STRONG_MATCH_SCORE = 75;

// Reused as a cap for "years experience -> 100%" normalization
const EXPERIENCE_SCORE_CAP_YEARS = 10;

// Rating not yet established (reviewCount === 0) — neutral, not punishing
// a genuinely good but new mentor to 0.
const RATING_NOT_ESTABLISHED_SCORE = 60;

const MATCH_LABELS = Object.freeze([
  { min: 85, label: "Excellent Match" },
  { min: STRONG_MATCH_SCORE, label: "Strong Match" },
  { min: RECOMMENDATION_MIN_SCORE, label: "Good Match" },
  { min: 20, label: "Partial Match" },
  { min: 0, label: "Weak Match" }
]);

const RECOMMENDATION_SCAN_LIMIT = 200;

module.exports = {
  SCORE_WEIGHTS,
  RECOMMENDATION_MIN_SCORE,
  STRONG_MATCH_SCORE,
  EXPERIENCE_SCORE_CAP_YEARS,
  RATING_NOT_ESTABLISHED_SCORE,
  MATCH_LABELS,
  RECOMMENDATION_SCAN_LIMIT
};