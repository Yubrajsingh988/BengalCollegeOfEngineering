import axiosClient from "./axiosClient";

export const getCareerAdvice = async (question) => {
  return await axiosClient.post("/ai/career-assistant", { question });
};

export const getResumeReview = async () => {
  return await axiosClient.post("/ai/resume-review");
};

export const getSearchIntent = async (query) => {
  return await axiosClient.post("/ai/search-intent", { query });
};

export const getAIRoadmap = async () => {
  return await axiosClient.get("/learning/resources/ai-roadmap");
};

export const getCareerInsight = async () => {
  return await axiosClient.post("/ai/career-insight");
};
