const { registerContextProvider } = require("../../ai/context/providerRegistry");
const { getProfileByUserId } = require("../services/profile.service");

registerContextProvider("profile", async (userId) => {
  const profile = await getProfileByUserId(userId); // throws if missing — aiContextBuilder already catches it
  return {
    branch: profile.branch,
    department: profile.department,
    currentYear: profile.currentYear,
    interests: profile.interests,
    searchableSkills: profile.searchableSkills
  };
});