// backend/src/modules/recommendation/repositories/jobPool.repository.js
//
// Wraps every DB read in job.recommender.js's loadCandidateJobPool() and
// getJobMatchForCandidate(). canUserAccessJob() itself stays imported from
// jobs/services/job.service.js — that's cross-module business logic
// (visibility rules), not something this repository should own or
// duplicate; this file only wraps the *queries* around it.

const Job = require("../../jobs/models/Job");
const Profile = require("../../users/models/Profile");
const { canUserAccessJob } = require("../../jobs/services/job.service");

const DEFAULT_SCAN_LIMIT = 300;

const findViewerProfile = (userId) => Profile.findOne({ userId }).select("branch department").lean();

const findApprovedJobPool = (scanLimit = DEFAULT_SCAN_LIMIT) =>
  Job.find({
    status: "approved",
    isDeleted: false,
    isArchived: false,
    $or: [{ deadline: null }, { deadline: { $gte: new Date() } }]
  })
    .sort({ "metadata.featured": -1, "metadata.priority": -1, createdAt: -1 })
    .limit(scanLimit)
    .lean();

const findJobById = (jobId) => Job.findOne({ _id: jobId, isDeleted: false }).lean();

// Parallelized access-check (Phase 0 fix) — kept here since it's a
// data-access-adjacent concern (deciding which fetched rows the caller is
// even allowed to see), not scoring/eligibility business logic.
const filterJobsByAccess = async (jobs, userId, userRole, viewerProfile) => {
  const accessFlags = await Promise.all(jobs.map((job) => canUserAccessJob(job, userId, userRole, viewerProfile)));
  return jobs.filter((_, index) => accessFlags[index]);
};

// Convenience aggregate matching job.recommender.js's loadCandidateJobPool()
// exactly — swapping its body for a call to this function is the whole
// Phase 3 migration for that function.
const loadJobPool = async (userId, userRole, scanLimit = DEFAULT_SCAN_LIMIT) => {
  const [viewerProfile, jobs] = await Promise.all([
    findViewerProfile(userId),
    findApprovedJobPool(scanLimit)
  ]);

  return filterJobsByAccess(jobs, userId, userRole, viewerProfile);
};

module.exports = {
  findViewerProfile,
  findApprovedJobPool,
  findJobById,
  filterJobsByAccess,
  loadJobPool
};