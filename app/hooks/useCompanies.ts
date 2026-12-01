import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Company, ApiResponse } from "@/app/types";

export const COMPANIES_KEY = ["companies"];

export function useCompaniesList(search?: string) {
  return useQuery<ApiResponse<Company[]>>({
    queryKey: [...COMPANIES_KEY, search || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Company[]>>("/companies", {
        params: search ? { search } : undefined,
      });
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useCompanyById(id: string) {
  return useQuery<ApiResponse<Company>>({
    queryKey: [...COMPANIES_KEY, id],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Company>>(`/companies/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });
}

export const useCompany = useCompanyById;
export const useCompanies = useCompaniesList;

export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Company>) => api.post<ApiResponse<Company>>("/companies", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: COMPANIES_KEY });
    },
  });
}

export function useUpdateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Company> }) =>
      api.put<ApiResponse<Company>>(`/companies/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: COMPANIES_KEY });
    },
  });
}

export function useDeleteCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/companies/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: COMPANIES_KEY });
    },
  });
}
