import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Lead, ApiResponse } from "@/app/types";

export const LEADS_KEY = ["leads"];

export function useLeads(options: { stage?: string; leadType?: string; search?: string; enabled?: boolean } = {}) {
  const { stage, leadType, search, enabled = true } = options;
  return useQuery<ApiResponse<Lead[]>>({
    queryKey: [...LEADS_KEY, stage || "", leadType || "", search || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Lead[]>>("/leads", {
        params: {
          ...(stage ? { stage } : {}),
          ...(leadType ? { leadType } : {}),
          ...(search ? { search } : {}),
        },
      });
      return res.data;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useLeadById(id: string) {
  return useQuery<ApiResponse<Lead>>({
    queryKey: [...LEADS_KEY, id],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Lead>>(`/leads/${id}`);
      return res.data;
    },
    enabled: Boolean(id),
  });
}

export const useLead = useLeadById;

export interface LeadTimelineItem {
  id: string;
  category: "lead" | "audit" | "call" | "meeting" | "task" | "proposal" | "note";
  title: string;
  description?: string;
  timestamp: string;
  actor?: string;
  status?: string;
  priority?: string;
  dueDate?: string;
  refId?: string;
  meta?: any;
}

export function useLeadTimeline(leadId: string, enabled = true) {
  return useQuery<ApiResponse<LeadTimelineItem[]>>({
    queryKey: [...LEADS_KEY, leadId, "timeline"],
    queryFn: async () => {
      const res = await api.get<ApiResponse<LeadTimelineItem[]>>(`/leads/${leadId}/timeline`);
      return res.data;
    },
    enabled: Boolean(leadId) && enabled,
    staleTime: 10_000,
  });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Lead>) => api.post<ApiResponse<Lead>>("/leads", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LEADS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useUpdateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Lead> }) =>
      api.put<ApiResponse<Lead>>(`/leads/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LEADS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/leads/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LEADS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}
