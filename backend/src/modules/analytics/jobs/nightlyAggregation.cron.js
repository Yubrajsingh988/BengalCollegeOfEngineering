// backend/src/modules/analytics/jobs/nightlyAggregation.cron.js
//
// Same shape as core/bootstrap.js's scheduleJobExpiryCron: a self-contained
// scheduler function the bootstrap file imports and calls once, with its
// own try/catch so a failed run logs and moves on instead of crashing the
// process. Exported as scheduleAnalyticsAggregationCron to match that
// naming convention (scheduleMentorSessionCron, scheduleEventLifecycleCron).

const cron = require("node-cron");
const { computeAllUserStatistics } = require("../services/analyticsAggregation.service");
const logger = require("../../../shared/logger/logger");

const scheduleAnalyticsAggregationCron = () => {
  const runAggregation = async () => {
    try {
      const result = await computeAllUserStatistics();
      logger.info("Analytics nightly aggregation ran", {
        module: "Analytics",
        totalActive: result.totalActive,
        succeeded: result.succeeded,
        failed: result.failed
      });
    } catch (error) {
      logger.error("Analytics nightly aggregation failed", { module: "Analytics", error: error.message });
    }
  };

  // 2 AM daily — after the day's activity is done, before morning traffic.
  cron.schedule("0 2 * * *", runAggregation);
  logger.success("Analytics Nightly Aggregation Cron Scheduled");
};

module.exports = { scheduleAnalyticsAggregationCron };
