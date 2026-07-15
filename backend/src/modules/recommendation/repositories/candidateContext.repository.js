// backend/src/modules/recommendation/repositories/candidateContext.repository.js
//
// Phase 3 — pulls every raw DB read that job.recommender.js's
// loadCandidateContext() currently does directly, into one place. This
// file does DATA ACCESS ONLY — no scoring, no derivation math (that stays
// in job.recommender.js: pickLatestEducation, calculateTotalExperienceMonths,
// etc. are business logic, not repository concerns). If Mongo is ever
// swapped or sharded, only this file (+ jobPool/mentorPool/learningPool
// repositories) needs to change — every domain recommender stays as-is.

const SearchProfile = require("../../search/models/SearchProfile");
const Education = require("../../users/models/Education");
const Experience = require("../../users/models/Experience");
const Profile = require("../../users/models/Profile");
const LearningProgress = require("../../learning/models/LearningProgress");
const UserStatistics = require("../../analytics/models/UserStatistics");

const LEARNING_PROGRESS_SCAN_LIMIT = 100;

// SearchProfile is the single read-model recommendation depends on for
// skills/completion/careerGoal — same discipline documented in
// buildSearchProfile.js.
const findSearchProfile = (userId) => SearchProfile.findOne({ userId }).lean();

const findEducationRecords = (userId) =>
  Education.find({ userId }).select("cgpa branch endYear startYear current activeBacklogs").lean();

const findExperienceRecords = (userId) =>
  Experience.find({ userId }).select("startDate endDate currentlyWorking").lean();

// Nightly-cron-computed cache (modules/analytics/jobs/nightlyAggregation.cron.js).
// May be null for brand-new users before the first cron run — callers
// (scoreCalculator.calculateActivityScore) already handle that with a
// neutral fallback, so this repository just returns whatever's there.
const findUserStatistics = (userId) => UserStatistics.findOne({ userId }).lean();

// Academic fields used by learning.recommender.js's
// loadLearningCandidateContext() — kept as its own function (rather than
// folded into findSearchProfile) because SearchProfile doesn't snapshot
// semester/section today; this reads Profile directly for that slice.
const findAcademicProfile = (userId) => Profile.findOne({ userId }).select("department semester section").lean();

// Same try/catch-swallow behavior as the original loadCompletedLearningSkills
// — a failure here must never crash a recommendation request, it just
// means "no completed-learning-skill boost this time", not a 500.
const findCompletedLearningSkillTags = async (userId) => {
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

// Convenience aggregate matching the exact Promise.all shape
// job.recommender.js's loadCandidateContext() already runs — swapping its
// body for a single call to this function is the whole Phase 3 migration
// for that function (derivation logic below it stays untouched).
const loadCandidateRawData = async (userId) => {
  const [searchProfile, educationList, experienceList, completedLearningSkills, activityStats] = await Promise.all([
    findSearchProfile(userId),
    findEducationRecords(userId),
    findExperienceRecords(userId),
    findCompletedLearningSkillTags(userId),
    findUserStatistics(userId)
  ]);

  return { searchProfile, educationList, experienceList, completedLearningSkills, activityStats };
};

module.exports = {
  findSearchProfile,
  findEducationRecords,
  findExperienceRecords,
  findUserStatistics,
  findAcademicProfile,
  findCompletedLearningSkillTags,
  loadCandidateRawData
};