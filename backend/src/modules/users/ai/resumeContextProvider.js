const { registerContextProvider } = require("../../ai/context/providerRegistry");
const { getDefaultResume } = require("../services/resume.service");

registerContextProvider("resume", async (userId) => {
  const resume = await getDefaultResume(userId); // returns null if not found — null-check zaroori hai
  if (!resume) return null;
  return {
    skills: resume.highConfidenceSkills?.length ? resume.highConfidenceSkills : resume.extractedSkills,
    skillDetails: resume.skillDetails || [],
    links: resume.extractedLinks || {},
    education: resume.extractedEducation || [],
    experience: resume.extractedExperience || [],
    projects: resume.extractedProjects || [],
    atsScore: resume.atsScore
  };
});
