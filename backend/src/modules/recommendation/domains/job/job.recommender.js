// backend/src/modules/recommendation/domains/job/job.recommender.js
//
// Phase 3: all direct Mongoose reads now go through
// repositories/candidateContext.repository.js and
// repositories/jobPool.repository.js — this file only orchestrates and
// scores, it no longer knows what a Mongoose query looks like.
// Phase 4: reads LIVE weights via job.scoreWeights.getScoreWeights()
// instead of a static SCORE_WEIGHTS import, so
// recommendationWeightReview.cron.js's overrides actually take effect
// without a redeploy.

const candidateContextRepo = require("../../repositories/candidateContext.repository");
const jobPoolRepo = require("../../repositories/jobPool.repository");
const ApiError = require("../../../../shared/errors/ApiError");
const { track } = require("../../../analytics/services/analytics.service");
const EVENTS = require("../../../../shared/events/eventNames");
const recommendationCache = require("../../services/recommendationCache.service");
const { rankAndPaginate } = require("../../services/ranking.service");
const {
  calculateWeightedScore: calculateDomainWeightedScore,
  getMatchLabel: getDomainMatchLabel
} = require("../../core/scoring.engine");

const { checkEligibility } = require("./job.eligibility");
const { matchCombinedSkills, computeSkillOverlap } = require("../../utils/skillMatcher");
const {
  calculateExperienceScore,
  calculateEducationScore,
  calculateCareerGoalScore,
  calculateActivityScore
} = require("../../utils/scoreCalculator");
const {
  getScoreWeights,
  MATCH_LABELS,
  RECOMMENDATION_MIN_SCORE,
  RECOMMENDATION_SCAN_LIMIT,
  MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION
} = require("./job.scoreWeights");

const SAFE_SCAN_LIMIT = Number(RECOMMENDATION_SCAN_LIMIT) > 0 ? Number(RECOMMENDATION_SCAN_LIMIT) : 300;

// ─────────────────────────────────────────────────────────────
// Candidate context derivation — pure functions only, no DB access
// (all reads live in repositories/candidateContext.repository.js now).
// ─────────────────────────────────────────────────────────────

const pickLatestEducation = (educationList = []) => {
  if (!educationList.length) return null;
  const yearOf = (item) => (item.current ? 9999 : Number(item.endYear || item.startYear || 0));
  return educationList.slice().sort((a, b) => yearOf(b) - yearOf(a))[0];
};

const toMonthIndex = (date) => date.getFullYear() * 12 + date.getMonth();

const calculateTotalExperienceMonths = (experienceList = []) => {
  const coveredMonths = new Set();

  experienceList.forEach((item) => {
    if (!item.startDate) return;

    const start = new Date(item.startDate);
    const end = item.currentlyWorking ? new Date() : item.endDate ? new Date(item.endDate) : null;

    if (Number.isNaN(start.getTime()) || !end || Number.isNaN(end.getTime()) || end < start) return;

    const startMonth = toMonthIndex(start);
    const endMonth = toMonthIndex(end);

    for (let month = startMonth; month < endMonth; month += 1) {
      coveredMonths.add(month);
    }
  });

  return coveredMonths.size;
};

const loadCandidateContext = async (userId) => {
  const { searchProfile, educationList, experienceList, completedLearningSkills, activityStats } =
    await candidateContextRepo.loadCandidateRawData(userId);

  if (!searchProfile) {
    throw ApiError.notFound(
      "Search profile not found. Complete your profile first so recommendations can be generated."
    );
  }

  const latestEducation = pickLatestEducation(educationList);
  const experienceMonths = calculateTotalExperienceMonths(experienceList);
  const mergedSkills = Array.from(new Set([...(searchProfile.mergedSkills || []), ...completedLearningSkills]));

  return {
    userId,
    role: searchProfile.role,
    branch: searchProfile.branch || latestEducation?.branch || "",
    passoutYear: searchProfile.passoutYear,
    cgpa: latestEducation?.cgpa ?? null,
    backlogCount: latestEducation?.activeBacklogs ?? null,
    careerGoal: searchProfile.careerGoal || "",
    activityStats,
    mergedSkills,
    resumeSkills: searchProfile.resumeSkills || [],
    projectSkills: searchProfile.projectSkills || [],
    completedLearningSkills,
    experienceMonths,
    profileCompletion: searchProfile.profileCompletion || 0,
    recommendationEnabled: Boolean(searchProfile.recommendationEnabled)
  };
};

const loadCandidateJobPool = (userId, userRole) => jobPoolRepo.loadJobPool(userId, userRole, SAFE_SCAN_LIMIT);

// ─────────────────────────────────────────────────────────────
// Job-specific scoring
// ─────────────────────────────────────────────────────────────

const calculateJobMatch = (candidateContext = {}, job) => {
  const eligibility = checkEligibility(candidateContext, job);

  const requiredSkills = job?.requiredSkills || [];
  const preferredSkills = job?.preferredSkills || [];
  const requiredOverlap = computeSkillOverlap(candidateContext.mergedSkills, requiredSkills);
  const preferredOverlap = computeSkillOverlap(candidateContext.mergedSkills, preferredSkills);
  const resumeOverlap = matchCombinedSkills(candidateContext.resumeSkills, requiredSkills, preferredSkills);
  const projectOverlap = matchCombinedSkills(candidateContext.projectSkills, requiredSkills, preferredSkills);

  const experienceScore = calculateExperienceScore(candidateContext.experienceMonths, job.minExperienceYears);

  const educationScore = calculateEducationScore({
    candidateCGPA: candidateContext.cgpa,
    minimumCGPA: job?.eligibility?.minimumCGPA,
    candidateBranch: candidateContext.branch,
    allowedBranches: job?.eligibility?.allowedBranches
  });

  const careerGoalScore = calculateCareerGoalScore(candidateContext.careerGoal, job?.title, job?.category);
  const activityScore = calculateActivityScore(candidateContext.activityStats);

  const categoryScores = {
    requiredSkills: requiredOverlap.matchPercentage,
    preferredSkills: preferredOverlap.matchPercentage,
    resume: resumeOverlap.matchPercentage,
    projects: projectOverlap.matchPercentage,
    experience: experienceScore,
    education: educationScore,
    careerGoalAlignment: careerGoalScore,
    activityScore
  };

  // getScoreWeights() reads the LIVE weights — default unless
  // recommendationWeightReview.cron.js has applied an override during
  // this process's lifetime. Never a stale imported constant.
  const finalScore = calculateDomainWeightedScore(categoryScores, getScoreWeights());

  return {
    jobId: job._id,
    eligible: eligibility.eligible,
    ineligibleReasons: eligibility.reasons,
    finalScore,
    matchLabel: getDomainMatchLabel(finalScore, MATCH_LABELS),
    categoryScores,
    skillBreakdown: {
      requiredSkills: {
        matched: requiredOverlap.matchedSkills,
        partiallyMatched: requiredOverlap.partiallyMatchedSkills,
        missing: requiredOverlap.missingSkills,
        matchPercentage: requiredOverlap.matchPercentage
      },
      preferredSkills: {
        matched: preferredOverlap.matchedSkills,
        partiallyMatched: preferredOverlap.partiallyMatchedSkills,
        missing: preferredOverlap.missingSkills,
        matchPercentage: preferredOverlap.matchPercentage
      }
    }
  };
};

// ─────────────────────────────────────────────────────────────
// Public orchestration functions
// ─────────────────────────────────────────────────────────────

const trackRecommendationsShown = (userId, scoredItems) => {
  scoredItems.forEach(({ job, match }) => {
    track({
      event: EVENTS.RECOMMENDATION_NEW_JOB_MATCH,
      actorId: userId,
      targetId: job._id,
      targetType: "job",
      metadata: { finalScore: match.finalScore, matchLabel: match.matchLabel, context: "list" }
    });
  });
};

const trackCachedRecommendationsShown = (userId, jobs = []) => {
  jobs.forEach((job) => {
    track({
      event: EVENTS.RECOMMENDATION_NEW_JOB_MATCH,
      actorId: userId,
      targetId: job._id,
      targetType: "job",
      metadata: {
        finalScore: job.matchScore,
        matchLabel: job.matchLabel,
        context: "list",
        servedFromCache: true
      }
    });
  });
};

const getRecommendedJobs = async (
  userId,
  { page = 1, limit = 10, minScore = RECOMMENDATION_MIN_SCORE, forceRefresh = false } = {}
) => {
  const cacheParams = { page, limit, minScore };

  if (!forceRefresh) {
    const cached = recommendationCache.get(userId, cacheParams);
    if (cached) {
      trackCachedRecommendationsShown(userId, cached.jobs);
      return { ...cached, meta: { ...cached.meta, servedFromCache: true } };
    }
  }

  const candidate = await loadCandidateContext(userId);

  if (!candidate.recommendationEnabled || candidate.profileCompletion < MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION) {
    return {
      jobs: [],
      pagination: { total: 0, page: 1, limit: Number(limit), totalPages: 1 },
      meta: {
        recommendationsEnabled: false,
        profileCompletion: candidate.profileCompletion,
        requiredCompletion: MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION,
        message: `Complete at least ${MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION}% of your profile to unlock job recommendations.`
      }
    };
  }

  const jobPool = await loadCandidateJobPool(userId, candidate.role);
  const scoredJobs = jobPool.map((job) => ({ job, match: calculateJobMatch(candidate, job) }));
  const { items, pagination } = rankAndPaginate(scoredJobs, { minScore, eligibleOnly: true, page, limit });

  const jobs = items.map(({ job, match }) => ({
    ...job,
    matchScore: match.finalScore,
    matchLabel: match.matchLabel,
    categoryScores: match.categoryScores,
    skillBreakdown: match.skillBreakdown
  }));

  const result = {
    jobs,
    pagination,
    meta: {
      recommendationsEnabled: true,
      profileCompletion: candidate.profileCompletion,
      scannedJobs: jobPool.length,
      completedLearningSkillsCount: candidate.completedLearningSkills.length,
      servedFromCache: false
    }
  };

  recommendationCache.set(userId, cacheParams, result);
  trackRecommendationsShown(userId, items);

  return result;
};

const getJobMatchForCandidate = async (userId, jobId) => {
  const [candidate, job] = await Promise.all([
    loadCandidateContext(userId),
    jobPoolRepo.findJobById(jobId)
  ]);

  if (!job) {
    throw ApiError.notFound("Job not found");
  }

  const match = calculateJobMatch(candidate, job);

  track({
    event: EVENTS.RECOMMENDATION_NEW_JOB_MATCH,
    actorId: userId,
    targetId: job._id,
    targetType: "job",
    metadata: { finalScore: match.finalScore, matchLabel: match.matchLabel, context: "detail" }
  });

  return { job, candidate, match };
};

const calculateMatchScoreForApplication = async (userId, job) => {
  try {
    const candidate = await loadCandidateContext(userId);
    return calculateJobMatch(candidate, job).finalScore;
  } catch (error) {
    return 0;
  }
};

module.exports = {
  loadCandidateContext,
  loadCandidateJobPool,
  calculateJobMatch,
  getRecommendedJobs,
  getJobMatchForCandidate,
  calculateMatchScoreForApplication,
  calculateTotalExperienceMonths
};
