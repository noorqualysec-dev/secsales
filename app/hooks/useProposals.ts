import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Proposal, ProposalStatus, ApiResponse } from "@/app/types";

const PROPOSALS_KEY = ["proposals"];

export function useProposals() {
  return useQuery<ApiResponse<Proposal[]>>({
    queryKey: PROPOSALS_KEY,
    queryFn: async () => {
      const res = await api.get<ApiResponse<Proposal[]>>("/proposals");
      return res.data;
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useProposal(id?: string) {
  return useQuery<ApiResponse<Proposal>>({
    queryKey: ["proposals", id],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Proposal>>(`/proposals/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Proposal>) => api.post<ApiResponse<Proposal>>("/proposals", data),
    onSuccess: () => {
      return Promise.all([
        qc.invalidateQueries({ queryKey: PROPOSALS_KEY }),
        qc.invalidateQueries({ queryKey: ["leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "proposals"] }),
        qc.invalidateQueries({ queryKey: ["admin", "leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "lead"] }),
      ]);
    },
  });
}

export function useUpdateProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Proposal> }) =>
      api.put(`/proposals/${id}`, data),
    onSuccess: (_data, variables) => {
      return Promise.all([
        qc.invalidateQueries({ queryKey: PROPOSALS_KEY }),
        qc.invalidateQueries({ queryKey: ["proposals", variables.id] }),
        qc.invalidateQueries({ queryKey: ["leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "proposals"] }),
        qc.invalidateQueries({ queryKey: ["admin", "leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "lead"] }),
      ]);
    },
  });
}

export function useSendProposal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note, moveToProposalStage }: { id: string; note?: string; moveToProposalStage?: boolean }) =>
      api.post(`/proposals/${id}/send`, { note, moveToProposalStage: moveToProposalStage ?? true }),
    onSuccess: (_data, variables) => {
      return Promise.all([
        qc.invalidateQueries({ queryKey: PROPOSALS_KEY }),
        qc.invalidateQueries({ queryKey: ["proposals", variables.id] }),
        qc.invalidateQueries({ queryKey: ["leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "proposals"] }),
        qc.invalidateQueries({ queryKey: ["admin", "leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "lead"] }),
      ]);
    },
  });
}

export type ProposalDecision = {
  status: ProposalStatus;
  finalDecision?: boolean;
  reason?: string;
  customerMessage?: string;
  note?: string;
};

export function useRecordProposalDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProposalDecision }) =>
      api.post(`/proposals/${id}/decision`, data),
    onSuccess: (_data, variables) => {
      return Promise.all([
        qc.invalidateQueries({ queryKey: PROPOSALS_KEY }),
        qc.invalidateQueries({ queryKey: ["proposals", variables.id] }),
        qc.invalidateQueries({ queryKey: ["leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "proposals"] }),
        qc.invalidateQueries({ queryKey: ["admin", "leads"] }),
        qc.invalidateQueries({ queryKey: ["admin", "lead"] }),
      ]);
    },
  });
}
