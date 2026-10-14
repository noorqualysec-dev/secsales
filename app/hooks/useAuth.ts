"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@/app/types";
import {
  ADMIN_AUTH_EVENT,
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  PRIMARY_AUTH_EVENT,
  PRIMARY_TOKEN_KEY,
  PRIMARY_USER_KEY,
  clearAdminSession,
  clearPrimarySession,
  readStoredUser,
} from "@/app/utils/session";

export function useAuth(automaticRedirect: boolean = true) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const activeIdentity = useRef<string | null>(null);

  const checkAuth = useCallback(async () => {
    const storedToken =
      localStorage.getItem(PRIMARY_TOKEN_KEY) ||
      localStorage.getItem(ADMIN_TOKEN_KEY);
    const storedUser =
      readStoredUser(localStorage.getItem(PRIMARY_USER_KEY)) ||
      readStoredUser(localStorage.getItem(ADMIN_USER_KEY));

    const nextIdentity = storedToken && storedUser
      ? `${storedToken}:${storedUser._id}`
      : null;

    if (activeIdentity.current !== nextIdentity) {
      if (activeIdentity.current !== null) {
        await queryClient.cancelQueries();
        queryClient.clear();
      }
      activeIdentity.current = nextIdentity;
    }

    if (!storedToken || !storedUser) {
      if (storedToken || localStorage.getItem(PRIMARY_USER_KEY) || localStorage.getItem(ADMIN_USER_KEY)) {
        clearPrimarySession(false);
        clearAdminSession(false);
      }
      if (automaticRedirect) {
        router.replace("/login");
      }
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    setToken(storedToken);
    setUser(storedUser);
    setLoading(false);
  }, [automaticRedirect, queryClient, router]);

  useEffect(() => {
    let authCheckTimeout = 0;
    const scheduleAuthCheck = () => {
      window.clearTimeout(authCheckTimeout);
      authCheckTimeout = window.setTimeout(checkAuth, 0);
    };

    scheduleAuthCheck();

    // Listen for storage changes from other tabs/components
    const handleStorage = () => scheduleAuthCheck();
    window.addEventListener("storage", handleStorage);
    
    // Also listen for a custom event we can trigger manually
    window.addEventListener(PRIMARY_AUTH_EVENT, handleStorage);
    window.addEventListener(ADMIN_AUTH_EVENT, handleStorage);

    return () => {
      window.clearTimeout(authCheckTimeout);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(PRIMARY_AUTH_EVENT, handleStorage);
      window.removeEventListener(ADMIN_AUTH_EVENT, handleStorage);
    };
  }, [checkAuth]);

  const logout = () => {
    clearPrimarySession(false);
    clearAdminSession(false);
    queryClient.clear();
    window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
    router.replace("/login");
  };

  return { user, token, loading, logout, checkAuth };
}
