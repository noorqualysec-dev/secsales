import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Note, ApiResponse } from "@/app/types";

export const NOTES_KEY = ["notes"];

export function useNotes(options: { type?: string; id?: string; enabled?: boolean } = {}) {
  const { type, id, enabled = true } = options;
  return useQuery<ApiResponse<Note[]>>({
    queryKey: [...NOTES_KEY, type || "", id || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Note[]>>("/notes", {
        params: {
          ...(type ? { type } : {}),
          ...(id ? { id } : {}),
        },
      });
      return res.data;
    },
    enabled: enabled && (!type || Boolean(id)),
    staleTime: 30_000,
  });
}

export function useCreateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Note>) => api.post<ApiResponse<Note>>("/notes", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_KEY });
    },
  });
}

export function useUpdateNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Note> }) =>
      api.put<ApiResponse<Note>>(`/notes/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_KEY });
    },
  });
}

export function useDeleteNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/notes/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: NOTES_KEY });
    },
  });
}
