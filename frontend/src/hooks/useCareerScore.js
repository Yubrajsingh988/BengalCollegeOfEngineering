import { useQuery } from "@tanstack/react-query";
import { getMyAnalytics } from "../api/analytics.api";

export const useCareerScore = () => {
  return useQuery({
    queryKey: ["careerScore"],
    queryFn: async () => {
      const data = await getMyAnalytics();
      return data; // getMyAnalytics already returns the unwrapped data object
    },
    // Stale time set to infinity since it updates via nightly cron.
    // We only need to fetch it once per session to save bandwidth.
    staleTime: Infinity,
    retry: 1,
  });
};

