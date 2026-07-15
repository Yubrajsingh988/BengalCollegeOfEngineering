// backend/src/modules/recommendation/utils/scoreCalculator.js
const {
  EXPERIENCE_NOT_REQUIRED_SCORE,
  CAREER_GOAL_NOT_SPECIFIED_SCORE,
  ACTIVITY_STATS_MISSING_SCORE,
  MATCH_LABELS
} = require("../domains/job/job.scoreWeights");
const { SCORE_WEIGHTS } = require("../constants/scoreWeights");
const { weights } = require("../../../../config/careerScore.config");
const { computeCareerScore } = require("../../analytics/services/careerScore.service");

const clampPercentage = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(100, Math.max(0, number));
};

const calculateWeightedScore = (categoryScores = {}) => {
  const weightedSum = Object.keys(SCORE_WEIGHTS).reduce((sum, key) => {
    const score = clampPercentage(categoryScores[key]);
    const weight = SCORE_WEIGHTS[key];
    return sum + (score * weight) / 100;
  }, 0);

  return Math.round(weightedSum);
};

const calculateExperienceScore = (candidateExperienceMonths = 0, minExperienceYears = 0) => {
  const requiredMonths = Number(minExperienceYears || 0) * 12;

  if (requiredMonths <= 0) {
    return EXPERIENCE_NOT_REQUIRED_SCORE;
  }

  const candidateMonths = Number(candidateExperienceMonths || 0);

  if (candidateMonths <= 0) {
    return 0;
  }

  if (candidateMonths >= requiredMonths) {
    return 100;
  }

  return Math.round((candidateMonths / requiredMonths) * 100);
};

const calculateEducationScore = ({
  candidateCGPA = null,
  minimumCGPA = 0,
  candidateBranch = "",
  allowedBranches = []
} = {}) => {
  // ---- CGPA component (60%) ----
  let cgpaScore;
  if (!minimumCGPA || minimumCGPA <= 0) {
    cgpaScore = 100;
  } else if (candidateCGPA === null || candidateCGPA === undefined) {
    // CGPA record hi nahi hai -> engine ko pata nahi, neutral-low score do
    // (na 0 kyunki galat punish ho sakta hai, na 100 kyunki verify nahi hua).
    cgpaScore = 40;
  } else if (candidateCGPA >= minimumCGPA) {
    cgpaScore = 100;
  } else {
    cgpaScore = Math.round((candidateCGPA / minimumCGPA) * 100);
  }

  // ---- Branch component (40%) ----
  let branchScore;
  const normalizedAllowed = (allowedBranches || []).map((branch) =>
    String(branch).toLowerCase().trim()
  );
  const normalizedCandidateBranch = String(candidateBranch || "")
    .toLowerCase()
    .trim();

  if (normalizedAllowed.length === 0) {
    branchScore = 100;
  } else if (
    normalizedCandidateBranch &&
    normalizedAllowed.includes(normalizedCandidateBranch)
  ) {
    branchScore = 100;
  } else {
    branchScore = 0;
  }

  return Math.round(cgpaScore * 0.6 + branchScore * 0.4);
};

// Splits free text into lowercase word tokens for a simple, explainable
// overlap check — no external NLP dependency, keeps this deterministic
// and debuggable (important since scoring must stay explainable to users).
const tokenizeToWords = (text = "") =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

// Career Goal Alignment Score — how well a job's title/category lines up
// with the candidate's declared career goal (Profile.careerGoal, e.g.
// "Backend Developer"). Job model has no free-text "role" field, only
// `title` and a fixed `category` enum — both are used as the match target.
const calculateCareerGoalScore = (careerGoal = "", jobTitle = "", jobCategory = "") => {
  const goalWords = tokenizeToWords(careerGoal);

  if (goalWords.length === 0) {
    // Candidate hasn't set a career goal — neutral, not a penalty.
    return CAREER_GOAL_NOT_SPECIFIED_SCORE;
  }

  const targetWords = new Set([...tokenizeToWords(jobTitle), ...tokenizeToWords(jobCategory)]);

  if (targetWords.size === 0) {
    return CAREER_GOAL_NOT_SPECIFIED_SCORE;
  }

  const overlapCount = goalWords.filter((word) => targetWords.has(word)).length;

  if (overlapCount === 0) {
    // No shared words at all. Kept at 30 rather than 0 — job categories
    // are coarse and free-text goals won't always share exact vocabulary
    // with a job title even when genuinely relevant (e.g. goal "Backend
    // Developer" vs title "Software Engineer II" in category
    // "software-engineering"). A future Phase 2 upgrade can replace this
    // with a proper role-to-category mapping table for a sharper signal.
    return 30;
  }

  const overlapRatio = overlapCount / goalWords.length;
  return Math.round(clampPercentage(30 + overlapRatio * 70));
};

// Activity Score — reuses the same caps as careerScore.config.js (single
// source of truth for "what counts as 100% engagement" on each metric)
// but deliberately only combines learningHours/jobsApplied/
// mentorshipSessions/eventsAttended. profileCompletion, skillsVerified
// and resumeScore are excluded on purpose: those signals already drive
// categoryScores.resume/education/requiredSkills elsewhere in this same
// weighted score, so folding them in here too would double-count the
// same underlying data under two separate weight buckets.
const calculateActivityScore = (stats) => {
  if (!stats) {
    return ACTIVITY_STATS_MISSING_SCORE;
  }

  const { breakdown } = computeCareerScore(stats);
  const activityKeys = ["learningHours", "jobsApplied", "mentorshipSessions", "eventsAttended"];
  const activityScore = activityKeys.reduce((sum, key) => sum + Number(breakdown[key] || 0), 0);
  const activityMax = activityKeys.reduce((sum, key) => sum + Number(weights[key] || 0), 0);

  if (activityMax <= 0) {
    return ACTIVITY_STATS_MISSING_SCORE;
  }

  return Math.round(clampPercentage((activityScore / activityMax) * 100));
};

const getMatchLabel = (finalScore) => {
  const score = clampPercentage(finalScore);
  const found = MATCH_LABELS.find((entry) => score >= entry.min);
  return found ? found.label : "Weak Match";
};

module.exports = {
  clampPercentage,
  calculateWeightedScore,
  calculateExperienceScore,
  calculateEducationScore,
  calculateCareerGoalScore,
  calculateActivityScore,
  getMatchLabel
};
