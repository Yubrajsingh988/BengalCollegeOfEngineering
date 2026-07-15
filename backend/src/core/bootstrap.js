// backend/src/core/bootstrap.js
const cron = require("node-cron");
const createApp = require("./app");
const { connectDB } = require("../../config/database");
const { env, app: appConfig } = require("../../config");
const logger = require("../shared/logger/logger");
const cloudinary = require("../shared/media/cloudinary.config");
const { expireOverdueJobs } = require("../modules/jobs/services/job.service");
const { scheduleMentorSessionCron } = require("./scheduleMentorSessionCron");
const { scheduleEventLifecycleCron } = require("./scheduleEventLifecycleCron");
// NEW — Analytics nightly aggregation cron (Career Score + UserStatistics recompute).
const { scheduleAnalyticsAggregationCron } = require("../modules/analytics/jobs/nightlyAggregation.cron");
// Fix 3: register the weekly recommendation weight-review cron that was
// built but never wired up. Reporting runs unconditionally (weekly, safe);
// auto-tune only activates when RECOMMENDATION_AUTO_TUNE_ENABLED=true.
const { scheduleRecommendationWeightReviewCron } = require("../modules/recommendation/domains/job/recommendationWeightReview.cron");

// ─── AI context providers & fallbacks — self-registering side-effect
// imports (each file calls registerContextProvider()/registerFallback()
// internally on require). MUST load before any /ai route can be hit,
// otherwise buildContext() silently returns {} for these keys and every
// AI agent runs with an empty context. Confirmed missing from this file
// as of the current upload — this was the actual cause of the generic
// fallback message during testing, not a Python-side issue.

// Phase 3 — profile / resume
require("../modules/users/ai/profileContextProvider");
require("../modules/users/ai/resumeContextProvider");
require("../modules/users/ai/resumeFallback");

// Phase 4 — job match / learning path / mentor ranking
require("../modules/jobs/ai/jobContextProvider");
require("../modules/jobs/ai/jobFallback");
require("../modules/learning/ai/learningContextProvider");
require("../modules/learning/ai/learningFallback");
require("../modules/mentorship/ai/mentorContextProvider");
require("../modules/mentorship/ai/mentorFallback");

// Phase 5 — events / communities / feed spam-check
require("../modules/events/ai/eventContextProvider");
require("../modules/events/ai/eventFallback");
require("../modules/communities/ai/communityContextProvider");
require("../modules/communities/ai/communityFallback");
require("../modules/feed/ai/feedSpamContextProvider");
require("../modules/feed/ai/feedSpamFallback");

// Analytics — career_insight agent's context provider + fallback. Same
// self-registering pattern and same "must load before /ai routes" rule
// as every provider above — this was the exact gap flagged in the
// previous audit (files existed, this require did not).
require("../modules/analytics/ai/userStatisticsContextProvider");
require("../modules/analytics/ai/careerInsightFallback");

const validateStartup = () => {
  logger.success("Environment Loaded");
  logger.success("MongoDB Connected");
  logger.success("Express Ready");
  logger.success("Routes Registered");
  logger.success("Global Error Handler Registered");
};

const scheduleJobExpiryCron = () => {
  const runExpiry = async () => {
    try {
      const result = await expireOverdueJobs();
      logger.info("Job expiry cron ran", {
        module: "Jobs",
        modifiedCount: result?.data?.modifiedCount ?? 0
      });
    } catch (error) {
      logger.error("Job expiry cron failed", { module: "Jobs", error: error.message });
    }
  };

  cron.schedule("0 * * * *", runExpiry);
  runExpiry();
  logger.success("Job Expiry Cron Scheduled");
};

const checkCloudinaryConnection = () => {
  cloudinary
    .verifyConnection()
    .then((result) => {
      if (result.connected) {
        logger.success("Cloudinary Connection Verified");
      } else {
        logger.warn("Cloudinary connection could not be verified at startup", {
          module: "Media",
          reason: result.reason
        });
      }
    })
    .catch(() => {
      logger.warn("Cloudinary health check could not be run", { module: "Media" });
    });
};

const bootstrap = async () => {
  try {
    logger.info("Bootstrapping BCET Connect Backend...");

    if (!env.database.mongoUri) {
      throw new Error("MongoDB URI is missing");
    }

    await connectDB();
    const app = createApp();
    validateStartup();

    scheduleJobExpiryCron();
    scheduleMentorSessionCron();
    scheduleEventLifecycleCron();
    scheduleAnalyticsAggregationCron(); // NEW
    scheduleRecommendationWeightReviewCron(); // Fix 3: weekly insights + opt-in auto-tune
    checkCloudinaryConnection();

    logger.success(`${appConfig.name} Bootstrap Completed`);
    return app;
  } catch (error) {
    logger.error("Bootstrap Failed", error);
    throw error;
  }
};

module.exports = bootstrap;
