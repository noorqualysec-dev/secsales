import { useQuery } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { DashboardStats, ApiResponse } from "@/app/types";

export const DASHBOARD_STATS_KEY = ["dashboard", "stats"];

export function useDashboardStats() {
  return useQuery<ApiResponse<DashboardStats>>({
    queryKey: DASHBOARD_STATS_KEY,
    queryFn: async () => {
      const res = await api.get<ApiResponse<DashboardStats>>("/dashboard/stats");
      return res.data;
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}
