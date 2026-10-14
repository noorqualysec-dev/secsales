"use client";

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import type { User } from "@/app/types";
import {
  ADMIN_AUTH_EVENT,
  ADMIN_USER_KEY,
  PRIMARY_AUTH_EVENT,
  PRIMARY_USER_KEY,
  readStoredUser,
} from "@/app/utils/session";

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export function useProfile() {
  return useQuery<User, Error>({
    queryKey: ["userProfile"],
    queryFn: async () => {
      try {
        const response = await api.get<ApiResponse<User>>("/users/profile");
        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Failed to fetch user profile");
        }
        return response.data.data;
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          const message = err.response?.data?.message || err.message || "Failed to fetch user profile";
          throw new Error(message);
        }
        if (err instanceof Error) {
          throw err;
        }
        throw new Error("Failed to fetch user profile");
      }
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { name: string }) => {
      try {
        const response = await api.put<ApiResponse<User>>("/users/profile", data);
        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Failed to update profile");
        }
        return response.data;
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          const message = err.response?.data?.message || err.message || "Failed to update profile";
          throw new Error(message);
        }
        if (err instanceof Error) {
          throw err;
        }
        throw new Error("Failed to update profile");
      }
    },
    onSuccess: (response) => {
      if (response.data) {
        const updatedUser = response.data;
        queryClient.setQueryData(["userProfile"], updatedUser);

        // Synchronize local session storage for both standard and admin auth
        if (typeof window !== "undefined") {
          const storedPrimary = readStoredUser(localStorage.getItem(PRIMARY_USER_KEY));
          if (storedPrimary) {
            const nextPrimary = { ...storedPrimary, name: updatedUser.name };
            localStorage.setItem(PRIMARY_USER_KEY, JSON.stringify(nextPrimary));
            window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
          }

          const storedAdmin = readStoredUser(localStorage.getItem(ADMIN_USER_KEY));
          if (storedAdmin) {
            const nextAdmin = { ...storedAdmin, name: updatedUser.name };
            localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(nextAdmin));
            window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
          }
        }
      }
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (payload: ChangePasswordPayload) => {
      try {
        const response = await api.put<ApiResponse<null>>("/users/change-password", payload);
        if (!response.data.success) {
          throw new Error(response.data.message || "Failed to change password");
        }
        return response.data;
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          const message = err.response?.data?.message || err.message || "Failed to change password";
          throw new Error(message);
        }
        if (err instanceof Error) {
          throw err;
        }
        throw new Error("Failed to change password");
      }
    },
  });
}
