// backend/src/modules/recommendation/services/recommendation.service.js
//
// ⚠️  DEPRECATED — do NOT add new imports of this file.
//
// This is the legacy recommendation pipeline (Phase 0-2). All active
// consumers have been migrated to domains/job/job.recommender.js which
// uses the repository pattern and live-tunable score weights:
//   - modules/jobs/services/application.service.js  → Fix 2
//   - modules/jobs/ai/jobContextProvider.js          → Fix 2
//   - modules/feed/services/feedRecommendationInjector.js → Fix 2 + 4
//
// This file is kept (not deleted) intentionally — removal is a separate
// deliberate PR after team review. Until then, treat it as dead code.
// ──────────────────────────────────────────────────────────────────────
const SearchProfile = require("../../search/models/SearchProfile");
const Education = require("../../users/models/Education");
const Experience = require("../../users/models/Experience");
const Job = require("../../jobs/models/Job");
const LearningProgress = require("../../learning/models/LearningProgress");
const UserStatistics = require("../../analytics/models/UserStatistics");
const { canUserAccessJob } = require("../../jobs/services/job.service");
const Profile = require("../../users/models/Profile");
const ApiError = require("../../../shared/errors/ApiError");
const { track } = require("../../analytics/services/analytics.service");
const EVENTS = require("../../../shared/events/eventNames");
const recommendationCache = require("./recommendationCache.service");

const { calculateJobMatch } = require("./matchScore.service");
const { rankAndPaginate } = require("./ranking.service");
const {
  RECOMMENDATION_MIN_SCORE,
  RECOMMENDATION_SCAN_LIMIT,
  MIN_PROFILE_COMPLETION_FOR_RECOMMENDATION
} = require("../constants/scoreWeights");
const SAFE_SCAN_LIMIT = Number(RECOMMENDATION_SCAN_LIMIT) > 0 ? Number(RECOMMENDATION_SCAN_LIMIT) : 300;
const LEARNING_PROGRESS_SCAN_LIMIT = 100;

const pickLatestEducation = (educationList = []) => {
  if (!educationList.length) return null;

  const yearOf = (item) => (item.current ? 9999 : Number(item.endYear || item.startYear || 0));

  return educationList.slice().sort((a, b) => yearOf(b) - yearOf(a))[0];
};

const calculateMonthsBetween = (startDate, endDate, currentlyWorking) => {
  if (!startDate) return 0;
  const start = new Date(startDate);
  const end = currentlyWorking ? new Date() : endDate ? new Date(endDate) : null;
  if (!end) return 0;

  const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  return Math.max(months, 0);
};

const calculateTotalExperienceMonths = (experienceList = []) => {
  return experienceList.reduce(
    (total, item) => total + calculateMonthsBetween(item.startDate, item.endDate, item.currentlyWorking),
    0
  );
};

const loadCompletedLearningSkills = async (userId) => {
  try {
    const completedRows = await LearningProgress.find({ userId, status: "completed" })
      .select("resourceId")
      .sort({ updatedAt: -1 })
      .limit(LEARNING_PROGRESS_SCAN_LIMIT)
      .populate({ path: "resourceId", select: "tags", options: { lean: true } })
      .lean();

    const skillSet = new Set();
    completedRows.forEach((row) => {
      (row.resourceId?.tags || []).forEach((tag) => skillSet.add(tag));
    });

    return Array.from(skillSet);
  } catch (err) {
    return [];
  }
};

const loadCandidateContext = async (userId) => {
  const [searchProfile, educationList, experienceList, completedLearningSkills, activityStats] = await Promise.all([
    SearchProfile.findOne({ userId }).lean(),
    Education.find({ userId }).select("cgpa branch endYear startYear current activeBacklogs").lean(),
    Experience.find({ userId }).select("startDate endDate currentlyWorking").lean(),
    loadCompletedLearningSkills(userId),
    // Phase 1: reused for Activity Score. Nightly-cron-computed cache
    // (see modules/analytics/jobs/nightlyAggregation.cron.js) — may be
    // null for brand-new users before the first cron run; scoreCalculator
    // handles that with a neutral fallback, not a crash or a 0.
    UserStatistics.findOne({ userId }).lean()
  ]);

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

const loadCandidateJobPool = async (userId, userRole) => {
  const viewerProfile = await Profile.findOne({ userId }).select("branch department").lean();
  const jobs = await Job.find({
    status: "approved",
    isDeleted: false,
    isArchived: false,
    $or: [{ deadline: null }, { deadline: { $gte: new Date() } }]
  })
    .sort({ "metadata.featured": -1, "metadata.priority": -1, createdAt: -1 })
    .limit(SAFE_SCAN_LIMIT)
    .lean();

  const accessFlags = await Promise.all(
    jobs.map((job) => canUserAccessJob(job, userId, userRole, viewerProfile))
  );

  return jobs.filter((_, index) => accessFlags[index]);
};

const trackRecommendationsShown = (userId, scoredItems) => {
  scoredItems.forEach(({ job, match }) => {
    track({
      event: EVENTS.RECOMMENDATION_NEW_JOB_MATCH,
      actorId: userId,
      targetId: job._id,
      targetType: "job",
      metadata: {
        finalScore: match.finalScore,
        matchLabel: match.matchLabel,
        context: "list"
      }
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

  const scoredJobs = jobPool.map((job) => ({
    job,
    match: calculateJobMatch(candidate, job)
  }));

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
    Job.findOne({ _id: jobId, isDeleted: false }).lean()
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
    const match = calculateJobMatch(candidate, job);
    return match.finalScore;
  } catch (error) {
    return 0;
  }
};

module.exports = {
  loadCandidateContext,
  loadCandidateJobPool,
  getRecommendedJobs,
  getJobMatchForCandidate,
  calculateMatchScoreForApplication
};
