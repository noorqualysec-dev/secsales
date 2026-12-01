import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Proposal, ApiResponse } from "@/app/types";

export const PROPOSALS_KEY = ["proposals"];

export function useProposals(options: { status?: string; scope?: string; leadId?: string; enabled?: boolean } = {}) {
  const { status, scope, leadId, enabled = true } = options;
  return useQuery<ApiResponse<Proposal[]>>({
    queryKey: [...PROPOSALS_KEY, status || "", scope || "", leadId || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Proposal[]>>("/proposals", {
        params: {
          ...(status ? { status } : {}),
          ...(scope ? { scope } : {}),
          ...(leadId ? { leadId } : {}),
        },
      });
      return res.data;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useProposalById(id: string) {
  return useQuery<ApiResponse<Proposal>>({
    queryKey: [...PROPOSALS_KEY, id],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Proposal>>(`/proposals/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });
}

export const useProposal = useProposalById;

export function useCreateProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Proposal>) => api.post<ApiResponse<Proposal>>("/proposals", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROPOSALS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useUpdateProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Proposal> }) =>
      api.put<ApiResponse<Proposal>>(`/proposals/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROPOSALS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useDeleteProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/proposals/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: PROPOSALS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}
