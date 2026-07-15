// backend/src/modules/recommendation/domains/learning/learning.recommender.js
// Phase 3: academic-profile read, completed-resource-ids, and the
// resource pool query all go through repositories now
// (candidateContext.repository.js / learningPool.repository.js).
// Cross-domain reuse (loadCandidateContext, loadCandidateJobPool,
// calculateJobMatch from the job domain) is unchanged — that's
// intentional design, not something Phase 3 touches.
//
// Fix 1: MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION is cross-imported from
// job.scoreWeights.js — single source of truth for the 60% threshold.

const { checkEligibility } = require("./learning.eligibility");
const candidateContextRepo = require("../../repositories/candidateContext.repository");
const learningPoolRepo = require("../../repositories/learningPool.repository");
const {
  loadCandidateContext,
  loadCandidateJobPool,
  calculateJobMatch
} = require("../job/job.recommender");
const { computeSkillOverlap } = require("../../utils/skillMatcher");
const { calculateWeightedScore, getMatchLabel, clampPercentage } = require("../../core/scoring.engine");
const { paginate } = require("../../services/ranking.service");
const {
  SCORE_WEIGHTS,
  MATCH_LABELS,
  RATING_NOT_ESTABLISHED_SCORE,
  POPULARITY_ENGAGEMENT_CAP,
  RECOMMENDATION_MIN_SCORE,
  RECOMMENDATION_SCAN_LIMIT
} = require("./learning.scoreWeights");
const { MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION } = require("../job/job.scoreWeights");

const SAFE_SCAN_LIMIT = Number(RECOMMENDATION_SCAN_LIMIT) > 0 ? Number(RECOMMENDATION_SCAN_LIMIT) : 200;
const SKILL_GAP_JOB_SCAN_LIMIT = 25;

const calculateSkillGapScore = (candidateContext, resource) => {
  const skillGaps = candidateContext.skillGaps || [];
  if (skillGaps.length === 0) return 50;
  const overlap = computeSkillOverlap(skillGaps, resource?.tags || []);
  return overlap.matchPercentage;
};

const calculateCareerRelevanceScore = (candidateContext, resource) => {
  const candidateSignals = [
    ...(candidateContext.mergedSkills || []),
    ...(candidateContext.careerGoal ? [candidateContext.careerGoal] : [])
  ];
  const overlap = computeSkillOverlap(candidateSignals, resource?.tags || []);
  return overlap.matchPercentage;
};

const calculateAcademicFitScore = (candidateContext, resource) => {
  const sameDepartment =
    candidateContext.department &&
    String(resource?.department || "").toLowerCase() === String(candidateContext.department).toLowerCase();
  const sameSemester = candidateContext.semester && Number(resource?.semester) === Number(candidateContext.semester);

  if (sameDepartment && sameSemester) return 100;
  if (sameDepartment) return 65;
  return 30;
};

const calculateQualityScore = (resource) => {
  const rating = Number(resource?.ratingAverage || 0);
  const ratingCount = Number(resource?.ratingCount || 0);
  const isVerified = Boolean(resource?.verifiedBy);

  const baseline = isVerified ? RATING_NOT_ESTABLISHED_SCORE + 10 : RATING_NOT_ESTABLISHED_SCORE;

  if (ratingCount === 0) {
    return clampPercentage(baseline);
  }

  const rawScore = clampPercentage((rating / 5) * 100);
  const confidenceWeight = Math.min(ratingCount / 5, 1);
  return Math.round(rawScore * confidenceWeight + baseline * (1 - confidenceWeight));
};

const calculatePopularityScore = (resource) => {
  const engagement =
    Number(resource?.viewCount || 0) + Number(resource?.downloadCount || 0) * 2 + Number(resource?.bookmarkCount || 0) * 3;
  return Math.round(clampPercentage((engagement / POPULARITY_ENGAGEMENT_CAP) * 100));
};

const calculateResourceMatch = (candidateContext = {}, resource) => {
  const eligibility = checkEligibility(candidateContext, resource);

  const categoryScores = {
    skillGapMatch: calculateSkillGapScore(candidateContext, resource),
    careerRelevance: calculateCareerRelevanceScore(candidateContext, resource),
    academicFit: calculateAcademicFitScore(candidateContext, resource),
    qualitySignal: calculateQualityScore(resource),
    popularity: calculatePopularityScore(resource)
  };

  const finalScore = calculateWeightedScore(categoryScores, SCORE_WEIGHTS);

  return {
    resourceId: resource._id,
    eligible: eligibility.eligible,
    ineligibleReasons: eligibility.reasons,
    finalScore,
    matchLabel: getMatchLabel(finalScore, MATCH_LABELS),
    categoryScores
  };
};

const deriveSkillGapsFromJobs = async (candidateContext) => {
  const jobPool = await loadCandidateJobPool(candidateContext.userId, candidateContext.role);
  const gapSet = new Set();

  jobPool.slice(0, SKILL_GAP_JOB_SCAN_LIMIT).forEach((job) => {
    const match = calculateJobMatch(candidateContext, job);
    (match.skillBreakdown?.requiredSkills?.missing || []).forEach((skill) => gapSet.add(skill));
  });

  return Array.from(gapSet);
};

const loadLearningCandidateContext = async (userId) => {
  const candidate = await loadCandidateContext(userId);
  const [academicProfile, completedResourceIds] = await Promise.all([
    candidateContextRepo.findAcademicProfile(userId),
    learningPoolRepo.findCompletedResourceIds(userId)
  ]);

  const enrichedCandidate = {
    ...candidate,
    department: candidate.department || academicProfile?.department || "",
    semester: academicProfile?.semester || null,
    section: academicProfile?.section || "",
    completedResourceIds
  };

  return {
    ...enrichedCandidate,
    skillGaps: await deriveSkillGapsFromJobs(enrichedCandidate)
  };
};

const loadLearningResourcePool = () => learningPoolRepo.findPublishedResourcePool(SAFE_SCAN_LIMIT);

const rankResourceMatches = (scoredResources = [], minScore = RECOMMENDATION_MIN_SCORE) =>
  scoredResources
    .filter(({ match }) => match.eligible && match.finalScore >= minScore)
    .sort((a, b) => {
      const scoreDiff = b.match.finalScore - a.match.finalScore;
      if (scoreDiff !== 0) return scoreDiff;

      const ratingDiff = Number(b.resource.ratingAverage || 0) - Number(a.resource.ratingAverage || 0);
      if (ratingDiff !== 0) return ratingDiff;

      const engagementA =
        Number(a.resource.viewCount || 0) + Number(a.resource.downloadCount || 0) + Number(a.resource.bookmarkCount || 0);
      const engagementB =
        Number(b.resource.viewCount || 0) + Number(b.resource.downloadCount || 0) + Number(b.resource.bookmarkCount || 0);
      if (engagementB !== engagementA) return engagementB - engagementA;

      return new Date(b.resource.createdAt || 0) - new Date(a.resource.createdAt || 0);
    });

const getRecommendedLearning = async (
  userId,
  { page = 1, limit = 10, minScore = RECOMMENDATION_MIN_SCORE } = {}
) => {
  const candidate = await loadLearningCandidateContext(userId);

  // Fix 1: enforce the same ≥60% profile-completion gate that job
  // recommendations already apply (docs/02-business-rules.md).
  if (!candidate.recommendationEnabled || candidate.profileCompletion < MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION) {
    return {
      resources: [],
      pagination: { total: 0, page: 1, limit: Number(limit), totalPages: 1 },
      meta: {
        recommendationsEnabled: false,
        profileCompletion: candidate.profileCompletion,
        requiredCompletion: MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION,
        message: `Complete at least ${MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION}% of your profile to unlock learning recommendations.`
      }
    };
  }

  const resourcePool = await loadLearningResourcePool();
  const scoredResources = resourcePool.map((resource) => ({ resource, match: calculateResourceMatch(candidate, resource) }));
  const ranked = rankResourceMatches(scoredResources, minScore);
  const { items, pagination } = paginate(ranked, { page, limit });

  const resources = items.map(({ resource, match }) => ({
    ...resource,
    matchScore: match.finalScore,
    matchLabel: match.matchLabel,
    categoryScores: match.categoryScores
  }));

  return {
    resources,
    pagination,
    meta: {
      recommendationsEnabled: true,
      scannedResources: resourcePool.length,
      skillGaps: candidate.skillGaps
    }
  };
};

module.exports = {
  calculateResourceMatch,
  getRecommendedLearning
};