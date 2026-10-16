import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Company, ApiResponse } from "@/app/types";

export const COMPANIES_LIST_KEY = ["companies", "list"];

export function useCompaniesList(search?: string) {
  return useQuery<ApiResponse<Company[]>>({
    queryKey: [...COMPANIES_LIST_KEY, search || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Company[]>>("/companies", {
        params: search ? { search } : undefined,
      });
      return res.data;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Company>) => api.post<ApiResponse<Company>>("/companies", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: COMPANIES_LIST_KEY });
    },
  });
}
