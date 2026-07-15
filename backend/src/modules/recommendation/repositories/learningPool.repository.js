// backend/src/modules/recommendation/repositories/learningPool.repository.js
//
// Wraps every DB read in learning.recommender.js's
// loadLearningCandidateContext() and loadLearningResourcePool(). Note:
// deriveSkillGapsFromJobs() (which calls loadCandidateJobPool +
// calculateJobMatch from the job domain) deliberately stays OUT of this
// file — it's cross-domain orchestration logic, not a raw data read, and
// belongs in learning.recommender.js where that intentional cross-domain
// reuse is documented.

const LearningResource = require("../../learning/models/LearningResource");
const LearningProgress = require("../../learning/models/LearningProgress");

const DEFAULT_SCAN_LIMIT = 200;

const findPublishedResourcePool = (scanLimit = DEFAULT_SCAN_LIMIT) =>
  LearningResource.find({
    status: "published",
    isArchived: false
  })
    .sort({ ratingAverage: -1, ratingCount: -1, bookmarkCount: -1, viewCount: -1, createdAt: -1 })
    .limit(scanLimit)
    .lean();

const findCompletedResourceIds = async (userId) => {
  const progressRows = await LearningProgress.find({ userId, status: "completed" })
    .select("resourceId")
    .lean();

  return progressRows.map((row) => row.resourceId).filter(Boolean);
};

module.exports = {
  findPublishedResourcePool,
  findCompletedResourceIds
};