const { registerFallback } = require("../../ai/orchestrator/fallbackRegistry");
const { getDefaultResume } = require("../services/resume.service");

registerFallback("resume_review", async (userId) => {
  const resume = await getDefaultResume(userId);
  return {
    skills: resume?.highConfidenceSkills?.length ? resume.highConfidenceSkills : (resume?.extractedSkills || []),
    note: "AI review unavailable, showing parsed skills only"
  };
});