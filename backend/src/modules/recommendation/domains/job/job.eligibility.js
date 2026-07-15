// backend/src/modules/recommendation/domains/job/job.eligibility.js
//
// Verified against the real services/eligibility.service.js. Now uses
// core/eligibility.engine.js's dynamic-reason support to restore the
// original's exact messages (e.g. the actual required CGPA number),
// which the static-string version couldn't express.

const { runEligibilityRules } = require("../../core/eligibility.engine");
const { normalizeText } = require("../../utils/normalization");

const isJobOpenForRecommendation = (job) => {
  if (!job) return false;
  if (job.isDeleted) return false;
  if (job.isArchived) return false;
  if (job.status !== "approved") return false;
  if (job.deadline && new Date() > new Date(job.deadline)) return false;
  return true;
};

const hasRequiredSkills = (job) =>
  Array.isArray(job?.requiredSkills) && job.requiredSkills.some((skill) => normalizeText(skill));

const isRoleEligible = (job, candidateRole) => {
  const role = normalizeText(candidateRole).toLowerCase();
  if (!role) return false;

  const allowedRoles = job?.eligibility?.allowedRoles;
  const targetRoles = job?.targetRoles;

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!allowedRoles.map((r) => String(r).toLowerCase()).includes(role)) return false;
  }

  if (Array.isArray(targetRoles) && targetRoles.length > 0) {
    if (!targetRoles.map((r) => String(r).toLowerCase()).includes(role)) return false;
  }

  return true;
};

const isBranchEligible = (job, candidateBranch) => {
  const allowedBranches = job?.eligibility?.allowedBranches;
  if (!Array.isArray(allowedBranches) || allowedBranches.length === 0) return true;

  const branch = normalizeText(candidateBranch).toLowerCase();
  if (!branch) return false;

  return allowedBranches.map((b) => normalizeText(b).toLowerCase()).includes(branch);
};

const isCGPAEligible = (job, candidateCGPA) => {
  const minimumCGPA = Number(job?.eligibility?.minimumCGPA || 0);
  if (!minimumCGPA || minimumCGPA <= 0) return true;
  // Fix 5: null CGPA must NOT be treated as eligible when the job has a
  // CGPA requirement. Previously returning true here let students bypass
  // CGPA gates by simply not adding their CGPA to their education profile.
  if (candidateCGPA === null || candidateCGPA === undefined) return false;
  return Number(candidateCGPA) >= minimumCGPA;
};

const isPassoutYearEligible = (job, candidatePassoutYear) => {
  const passoutYears = job?.eligibility?.passoutYears;
  if (!Array.isArray(passoutYears) || passoutYears.length === 0) return true;
  if (!candidatePassoutYear) return false;
  return passoutYears.map(Number).includes(Number(candidatePassoutYear));
};

const isBacklogEligible = (job, candidateBacklogCount = null) => {
  const backlogsAllowed = job?.eligibility?.backlogsAllowed;
  if (backlogsAllowed === false) {
    if (candidateBacklogCount === null || candidateBacklogCount === undefined) return true;
    return Number(candidateBacklogCount) === 0;
  }
  return true;
};

const JOB_ELIGIBILITY_RULES = [
  {
    check: (_candidate, job) => isJobOpenForRecommendation(job),
    reason: "Job is not currently open for applications"
  },
  {
    check: (_candidate, job) => hasRequiredSkills(job),
    reason: "Job is missing required skills and cannot be recommended"
  },
  {
    check: (candidate, job) => isRoleEligible(job, candidate.role),
    reason: "Your role is not eligible for this job"
  },
  {
    check: (candidate, job) => isBranchEligible(job, candidate.branch),
    reason: (candidate, job) =>
      `This job is restricted to specific branches${
        job?.eligibility?.allowedBranches?.length ? `: ${job.eligibility.allowedBranches.join(", ")}` : ""
      }.`
  },
  {
    check: (candidate, job) => isCGPAEligible(job, candidate.cgpa),
    // Fix 5: context-specific reason — tells student whether they need to
    // add their CGPA or actually improve it, instead of a generic message.
    reason: (candidate, job) =>
      candidate.cgpa === null || candidate.cgpa === undefined
        ? `This job requires a minimum CGPA of ${job?.eligibility?.minimumCGPA}. Please add your CGPA to your education profile to be considered.`
        : `Minimum CGPA required is ${job?.eligibility?.minimumCGPA}. Your CGPA: ${candidate.cgpa}.`
  },
  {
    check: (candidate, job) => isPassoutYearEligible(job, candidate.passoutYear),
    reason: (_candidate, job) =>
      `This job is open to passout years: ${(job?.eligibility?.passoutYears || []).join(", ")}.`
  },
  {
    check: (candidate, job) => isBacklogEligible(job, candidate.backlogCount),
    reason: "This job does not accept candidates with active backlogs"
  }
];

const checkEligibility = (candidate = {}, job) => runEligibilityRules(candidate, job, JOB_ELIGIBILITY_RULES);

module.exports = {
  checkEligibility,
  isJobOpenForRecommendation,
  hasRequiredSkills,
  isRoleEligible,
  isBranchEligible,
  isCGPAEligible,
  isPassoutYearEligible,
  isBacklogEligible
};
