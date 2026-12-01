import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Contact, ApiResponse } from "@/app/types";

export const CONTACTS_KEY = ["contacts"];

export function useContactsList(options: { search?: string; enabled?: boolean } = {}) {
  const { search, enabled = true } = options;
  return useQuery<ApiResponse<Contact[]>>({
    queryKey: [...CONTACTS_KEY, search || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Contact[]>>("/contacts", {
        params: search ? { search } : undefined,
      });
      return res.data;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Contact>) => api.post<ApiResponse<Contact>>("/contacts", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
    },
  });
}

export function useUpdateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Contact> }) =>
      api.put<ApiResponse<Contact>>(`/contacts/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
    },
  });
}

export function useDeleteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/contacts/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CONTACTS_KEY });
    },
  });
}
