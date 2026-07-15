// backend/src/modules/recommendation/controllers/recommendation.controller.js
const {
  getRecommendedJobs,
  getJobMatchForCandidate
} = require("../domains/job/job.recommender");
const { getRecommendedMentors } = require("../domains/mentor/mentor.recommender");
const { getRecommendedLearning } = require("../domains/learning/learning.recommender");
const sendResponse = require("../../../shared/response/sendResponse");
const asyncHandler = require("../../../shared/utils/asyncHandler");
const logger = require("../../../shared/logger/logger");

const getRecommendedJobsController = asyncHandler(async (req, res) => {
  const { page, limit, minScore, refresh } = req.query;

  const result = await getRecommendedJobs(req.user.id, {
    page,
    limit,
    minScore,
    forceRefresh: refresh === "true"
  });

  logger.info("Recommended jobs fetched", {
    module: "Recommendation",
    domain: "job",
    userId: req.user.id,
    scannedJobs: result.meta.scannedJobs || 0,
    returned: result.jobs.length,
    servedFromCache: Boolean(result.meta.servedFromCache)
  });

  return sendResponse(res, {
    success: true,
    message: result.meta.recommendationsEnabled
      ? "Recommended jobs fetched successfully"
      : result.meta.message,
    data: { jobs: result.jobs },
    meta: {
      pagination: result.pagination,
      ...result.meta
    }
  });
});

const getJobMatchController = asyncHandler(async (req, res) => {
  const { job, match } = await getJobMatchForCandidate(req.user.id, req.params.jobId);

  logger.info("Job match score computed", {
    module: "Recommendation",
    domain: "job",
    userId: req.user.id,
    jobId: req.params.jobId,
    finalScore: match.finalScore
  });

  return sendResponse(res, {
    success: true,
    message: "Job match score calculated successfully",
    data: {
      job: {
        _id: job._id,
        title: job.title,
        company: job.company
      },
      match
    }
  });
});

const getRecommendedMentorsController = asyncHandler(async (req, res) => {
  const { page, limit, minScore } = req.query;

  const result = await getRecommendedMentors(req.user.id, { page, limit, minScore });

  logger.info("Recommended mentors fetched", {
    module: "Recommendation",
    domain: "mentor",
    userId: req.user.id,
    scannedMentors: result.meta.scannedMentors || 0,
    returned: result.mentors.length
  });

  return sendResponse(res, {
    success: true,
    message: "Recommended mentors fetched successfully",
    data: { mentors: result.mentors },
    meta: {
      pagination: result.pagination,
      ...result.meta
    }
  });
});

const getRecommendedLearningController = asyncHandler(async (req, res) => {
  const { page, limit, minScore } = req.query;

  const result = await getRecommendedLearning(req.user.id, { page, limit, minScore });

  logger.info("Recommended learning fetched", {
    module: "Recommendation",
    domain: "learning",
    userId: req.user.id,
    scannedResources: result.meta.scannedResources || 0,
    returned: result.resources.length
  });

  return sendResponse(res, {
    success: true,
    message: "Recommended learning resources fetched successfully",
    data: { resources: result.resources },
    meta: {
      pagination: result.pagination,
      ...result.meta
    }
  });
});

module.exports = {
  getRecommendedJobsController,
  getJobMatchController,
  getRecommendedMentorsController,
  getRecommendedLearningController
};
