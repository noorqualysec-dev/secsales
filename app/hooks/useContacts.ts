import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { Contact, ApiResponse } from "@/app/types";

export const CONTACTS_LIST_KEY = ["contacts", "list"];

export function useContactsList(options: { companyId?: string; search?: string; enabled?: boolean } = {}) {
  const { companyId, search, enabled = true } = options;
  return useQuery<ApiResponse<Contact[]>>({
    queryKey: [...CONTACTS_LIST_KEY, companyId || "", search || ""],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Contact[]>>("/contacts", {
        params: {
          ...(companyId ? { companyId } : {}),
          ...(search ? { search } : {}),
        },
      });
      return res.data;
    },
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useCreateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Contact>) => api.post<ApiResponse<Contact>>("/contacts", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CONTACTS_LIST_KEY });
    },
  });
}
