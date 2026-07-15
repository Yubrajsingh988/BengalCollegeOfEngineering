// backend/src/modules/mentorship/ai/mentorContextProvider.js
const { registerContextProvider } = require("../../ai/context/providerRegistry");
const { listMentors } = require("../services/mentorProfile.service");

registerContextProvider("mentors", async (userId, contextParams = {}) => {
  const { domain, limit = 10 } = contextParams;

  const result = await listMentors({ domain, limit, isVerified: "true" }, userId);

  const mentors = (result.mentors || []).map((m) => ({
    userId: m.userId,
    fullName: m.fullName,
    domains: m.mentorProfile.domains,
    yearsExperience: m.mentorProfile.yearsExperience,
    company: m.mentorProfile.company,
    designation: m.mentorProfile.designation,
    rating: m.mentorProfile.rating
  }));

  return { mentors, domainFilter: domain || null };
});