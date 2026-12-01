import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Task, Call, Meeting, ApiResponse } from "@/app/types";

export const TASKS_KEY = ["tasks"];
export const CALLS_KEY = ["calls"];
export const MEETINGS_KEY = ["meetings"];

// ── Tasks Hooks ────────────────────────────────────────────────────────────────
export function useTasks(options: { status?: string; priority?: string; assignedTo?: string; search?: string } = {}) {
  const { status, priority, assignedTo, search } = options;
  return useQuery<ApiResponse<Task[]>>({
    queryKey: [...TASKS_KEY, status || "", priority || "", assignedTo || "", search || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Task[]>>("/tasks", {
        params: {
          ...(status ? { status } : {}),
          ...(priority ? { priority } : {}),
          ...(assignedTo ? { assignedTo } : {}),
          ...(search ? { search } : {}),
        },
      });
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Task>) => api.post<ApiResponse<Task>>("/tasks", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TASKS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Task> }) =>
      api.put<ApiResponse<Task>>(`/tasks/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TASKS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: TASKS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

// ── Calls Hooks ────────────────────────────────────────────────────────────────
export function useCalls(options: { status?: string; assignedTo?: string; leadId?: string } = {}) {
  const { status, assignedTo, leadId } = options;
  return useQuery<ApiResponse<Call[]>>({
    queryKey: [...CALLS_KEY, status || "", assignedTo || "", leadId || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Call[]>>("/calls", {
        params: {
          ...(status ? { status } : {}),
          ...(assignedTo ? { assignedTo } : {}),
          ...(leadId ? { leadId } : {}),
        },
      });
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useCreateCall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Call>) => api.post<ApiResponse<Call>>("/calls", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALLS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useUpdateCall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Call> }) =>
      api.put<ApiResponse<Call>>(`/calls/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALLS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useDeleteCall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/calls/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CALLS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

// ── Meetings Hooks ─────────────────────────────────────────────────────────────
export function useMeetings(options: { status?: string; assignedTo?: string; leadId?: string } = {}) {
  const { status, assignedTo, leadId } = options;
  return useQuery<ApiResponse<Meeting[]>>({
    queryKey: [...MEETINGS_KEY, status || "", assignedTo || "", leadId || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Meeting[]>>("/meetings", {
        params: {
          ...(status ? { status } : {}),
          ...(assignedTo ? { assignedTo } : {}),
          ...(leadId ? { leadId } : {}),
        },
      });
      return res.data;
    },
    staleTime: 30_000,
  });
}

export function useCreateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Meeting>) => api.post<ApiResponse<Meeting>>("/meetings", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MEETINGS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useUpdateMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Meeting> }) =>
      api.put<ApiResponse<Meeting>>(`/meetings/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MEETINGS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

export function useDeleteMeeting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/meetings/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MEETINGS_KEY });
      qc.invalidateQueries({ queryKey: ["dashboard", "stats"] });
    },
  });
}

// Aliases for compatibility
export const useScheduleMeeting = useCreateMeeting;
