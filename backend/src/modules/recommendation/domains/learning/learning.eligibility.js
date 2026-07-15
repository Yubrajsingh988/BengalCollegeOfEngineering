// backend/src/modules/recommendation/domains/learning/learning.eligibility.js
// New domain. Field names match modules/learning/models/LearningResource.js
// and modules/learning/constants/resource.constants.js exactly.

const { runEligibilityRules } = require("../../core/eligibility.engine");

const isResourcePublished = (resource) => {
  // Matches RESOURCE_STATUS.PUBLISHED from resource.constants.js
  return resource?.status === "published";
};

const isResourceNotArchived = (resource) => {
  return !resource?.isArchived;
};

// visibility can be college-wide / department / section-scoped; a hard
// department mismatch is excluded outright (section-level narrowing is
// left to the resource module's own read-access check, which recommendation
// intentionally doesn't duplicate here — only the coarse department gate).
const isDepartmentEligible = (resource, candidateDepartment) => {
  const visibility = resource?.visibility;
  if (visibility === "public" || visibility === "college") return true;

  if (!candidateDepartment) return true; // benefit of doubt if we don't know
  return String(resource?.department || "").toLowerCase() === String(candidateDepartment).toLowerCase();
};

// Candidate shouldn't get "recommended" a resource they already marked
// completed — recommendation is for discovery, not re-surfacing done work.
const isNotAlreadyCompleted = (candidate, resource) => {
  const completedIds = candidate?.completedResourceIds || [];
  return !completedIds.map(String).includes(String(resource?._id));
};

const LEARNING_ELIGIBILITY_RULES = [
  {
    check: (_candidate, resource) => isResourcePublished(resource),
    reason: "This resource is not yet published"
  },
  {
    check: (_candidate, resource) => isResourceNotArchived(resource),
    reason: "This resource has been archived"
  },
  {
    check: (candidate, resource) => isDepartmentEligible(resource, candidate.department),
    reason: "This resource is not visible to your department"
  },
  {
    check: (candidate, resource) => isNotAlreadyCompleted(candidate, resource),
    reason: "You have already completed this resource"
  }
];

const checkEligibility = (candidate = {}, resource) =>
  runEligibilityRules(candidate, resource, LEARNING_ELIGIBILITY_RULES);

module.exports = {
  isResourcePublished,
  isResourceNotArchived,
  isDepartmentEligible,
  isNotAlreadyCompleted,
  checkEligibility
};