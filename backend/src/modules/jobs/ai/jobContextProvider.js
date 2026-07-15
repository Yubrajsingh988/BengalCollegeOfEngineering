// backend/src/modules/jobs/ai/jobContextProvider.js
const { registerContextProvider } = require("../../ai/context/providerRegistry");
// Fix 2: re-pointed from legacy services/recommendation.service.js to the
// new domain pipeline so the AI context always uses live score weights.
const { getJobMatchForCandidate } = require("../../recommendation/domains/job/job.recommender");

registerContextProvider("jobMatch", async (userId, contextParams = {}) => {
  const { jobId } = contextParams;
  if (!jobId) return null; // agent called without a jobId in scope — nothing to explain

  const { job, match } = await getJobMatchForCandidate(userId, jobId);

  return {
    jobTitle: job.title,
    finalScore: match.finalScore,
    matchLabel: match.matchLabel,
    eligible: match.eligible,
    ineligibleReasons: match.ineligibleReasons,
    categoryScores: match.categoryScores,
    skillBreakdown: match.skillBreakdown
  };
});