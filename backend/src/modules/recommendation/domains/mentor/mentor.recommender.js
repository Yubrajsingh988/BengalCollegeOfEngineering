// backend/src/modules/recommendation/domains/mentor/mentor.recommender.js
// Phase 3: mentor pool + review-stats reads now go through
// repositories/mentorPool.repository.js. Candidate context still reuses
// job.recommender.js's loadCandidateContext (that's the intentional
// cross-domain sharing this file's design already relied on).
//
// Fix 1: MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION is cross-imported from
// job.scoreWeights.js — that file is the single source of truth for the
// 60% threshold shared across all recommendation domains.

const { checkEligibility } = require("./mentor.eligibility");
const mentorPoolRepo = require("../../repositories/mentorPool.repository");
const { loadCandidateContext } = require("../job/job.recommender");
const { computeSkillOverlap } = require("../../utils/skillMatcher");
const { calculateWeightedScore, getMatchLabel, clampPercentage } = require("../../core/scoring.engine");
const { paginate } = require("../../services/ranking.service");
const {
  SCORE_WEIGHTS,
  MATCH_LABELS,
  EXPERIENCE_SCORE_CAP_YEARS,
  RATING_NOT_ESTABLISHED_SCORE,
  RECOMMENDATION_MIN_SCORE,
  RECOMMENDATION_SCAN_LIMIT
} = require("./mentor.scoreWeights");
const { MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION } = require("../job/job.scoreWeights");

const SAFE_SCAN_LIMIT = Number(RECOMMENDATION_SCAN_LIMIT) > 0 ? Number(RECOMMENDATION_SCAN_LIMIT) : 200;

const calculateDomainMatchScore = (candidateContext, mentorProfile) => {
  const candidateSignals = [
    ...(candidateContext.mergedSkills || []),
    ...(candidateContext.careerGoal ? [candidateContext.careerGoal] : [])
  ];
  const overlap = computeSkillOverlap(candidateSignals, mentorProfile?.domains || []);
  return overlap.matchPercentage;
};

const calculateRatingScore = (mentorProfile) => {
  const rating = Number(mentorProfile?.rating || 0);
  const reviewCount = Number(mentorProfile?.reviewCount || 0);

  if (reviewCount === 0) {
    return RATING_NOT_ESTABLISHED_SCORE;
  }

  const rawScore = clampPercentage((rating / 5) * 100);
  const confidenceWeight = Math.min(reviewCount / 3, 1);
  return Math.round(rawScore * confidenceWeight + RATING_NOT_ESTABLISHED_SCORE * (1 - confidenceWeight));
};

const calculateExperienceScore = (mentorProfile) => {
  const years = Number(mentorProfile?.yearsExperience || 0);
  return Math.round(clampPercentage((years / EXPERIENCE_SCORE_CAP_YEARS) * 100));
};

const calculateAvailabilityScore = (mentorProfile) => {
  const slotCount = Array.isArray(mentorProfile?.availability) ? mentorProfile.availability.length : 0;
  if (slotCount === 0) return 0;
  return Math.round(clampPercentage((slotCount / 3) * 100));
};

const calculateAffinityScore = (candidateContext, mentorProfile) => {
  const candidateBranch = String(candidateContext.branch || "").toLowerCase().trim();
  const mentorCompany = String(mentorProfile?.company || "").toLowerCase().trim();
  if (!candidateBranch) return 50;
  return mentorCompany ? 60 : 50;
};

const calculateMentorMatch = (candidateContext = {}, mentorProfile) => {
  const eligibility = checkEligibility(candidateContext, mentorProfile);

  const categoryScores = {
    domainMatch: calculateDomainMatchScore(candidateContext, mentorProfile),
    ratingScore: calculateRatingScore(mentorProfile),
    experienceScore: calculateExperienceScore(mentorProfile),
    availabilityScore: calculateAvailabilityScore(mentorProfile),
    affinityScore: calculateAffinityScore(candidateContext, mentorProfile)
  };

  const finalScore = calculateWeightedScore(categoryScores, SCORE_WEIGHTS);

  return {
    mentorProfileId: mentorProfile._id,
    mentorUserId: mentorProfile.userId,
    eligible: eligibility.eligible,
    ineligibleReasons: eligibility.reasons,
    finalScore,
    matchLabel: getMatchLabel(finalScore, MATCH_LABELS),
    categoryScores
  };
};

const loadMentorPool = () => mentorPoolRepo.loadMentorPoolWithReviewStats(SAFE_SCAN_LIMIT);

const rankMentorMatches = (scoredMentors = [], minScore = RECOMMENDATION_MIN_SCORE) =>
  scoredMentors
    .filter(({ match }) => match.eligible && match.finalScore >= minScore)
    .sort((a, b) => {
      const scoreDiff = b.match.finalScore - a.match.finalScore;
      if (scoreDiff !== 0) return scoreDiff;

      const ratingDiff = Number(b.mentor.rating || 0) - Number(a.mentor.rating || 0);
      if (ratingDiff !== 0) return ratingDiff;

      const reviewDiff = Number(b.mentor.reviewCount || 0) - Number(a.mentor.reviewCount || 0);
      if (reviewDiff !== 0) return reviewDiff;

      return new Date(b.mentor.createdAt || 0) - new Date(a.mentor.createdAt || 0);
    });

const getRecommendedMentors = async (
  userId,
  { page = 1, limit = 10, minScore = RECOMMENDATION_MIN_SCORE } = {}
) => {
  const candidate = await loadCandidateContext(userId);

  // Fix 1: enforce the same ≥60% profile-completion gate that job
  // recommendations already apply (docs/02-business-rules.md).
  if (!candidate.recommendationEnabled || candidate.profileCompletion < MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION) {
    return {
      mentors: [],
      pagination: { total: 0, page: 1, limit: Number(limit), totalPages: 1 },
      meta: {
        recommendationsEnabled: false,
        profileCompletion: candidate.profileCompletion,
        requiredCompletion: MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION,
        message: `Complete at least ${MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION}% of your profile to unlock mentor recommendations.`
      }
    };
  }

  const mentorPool = await loadMentorPool();
  const scoredMentors = mentorPool.map((mentor) => ({ mentor, match: calculateMentorMatch(candidate, mentor) }));
  const ranked = rankMentorMatches(scoredMentors, minScore);
  const { items, pagination } = paginate(ranked, { page, limit });

  const mentors = items.map(({ mentor, match }) => ({
    ...mentor,
    matchScore: match.finalScore,
    matchLabel: match.matchLabel,
    categoryScores: match.categoryScores
  }));

  return {
    mentors,
    pagination,
    meta: {
      recommendationsEnabled: true,
      scannedMentors: mentorPool.length
    }
  };
};

module.exports = {
  calculateMentorMatch,
  getRecommendedMentors
};