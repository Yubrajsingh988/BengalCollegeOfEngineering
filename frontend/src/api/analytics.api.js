import axiosClient from "./axiosClient";

export const getMyAnalytics = async () => {
  const response = await axiosClient.get("/analytics/me");
  return response.data;
};

export const getAdminTrends = async (days = 30, module = "all") => {
  const response = await axiosClient.get("/analytics/admin/trends", {
    params: { days, module },
  });
  return response.data;
};
