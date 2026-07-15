const test = require("node:test");
const assert = require("node:assert/strict");

const { calculateJobMatch, calculateTotalExperienceMonths } = require("./job.recommender");
const { checkEligibility } = require("./job.eligibility");

test("total experience counts overlapping roles only once", () => {
  const months = calculateTotalExperienceMonths([
    { startDate: "2024-01-01", endDate: "2025-01-01" },
    { startDate: "2024-06-01", endDate: "2024-12-01" }
  ]);

  assert.equal(months, 12);
});

test("approved jobs without required skills are not recommendable", () => {
  const eligibility = checkEligibility(
    { role: "student", branch: "cse", cgpa: 8, passoutYear: 2027 },
    { status: "approved", requiredSkills: [], eligibility: {} }
  );

  assert.equal(eligibility.eligible, false);
  assert.ok(eligibility.reasons.includes("Job is missing required skills and cannot be recommended"));
});

test("missing required skills cannot receive a strong match score", () => {
  const match = calculateJobMatch(
    {
      role: "student",
      branch: "cse",
      cgpa: 8,
      passoutYear: 2027,
      mergedSkills: ["javascript"],
      resumeSkills: ["javascript"],
      projectSkills: ["javascript"],
      experienceMonths: 0
    },
    {
      _id: "job-1",
      status: "approved",
      requiredSkills: [],
      preferredSkills: [],
      eligibility: {},
      minExperienceYears: 0
    }
  );

  assert.equal(match.eligible, false);
});
