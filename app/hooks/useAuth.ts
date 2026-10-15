"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@/app/types";
import { api } from "@/app/services/api";
import {
  PRIMARY_AUTH_EVENT,
  ADMIN_AUTH_EVENT,
  PRIMARY_TOKEN_KEY,
  PRIMARY_USER_KEY,
  REFRESH_TOKEN_KEY,
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  clearAllSessions,
  getAccessToken,
  getRefreshToken,
  readStoredUser,
  isSessionInactive,
  markSessionExpired,
} from "@/app/utils/session";
import { useInactivityTimer } from "@/app/hooks/useInactivityTimer";

export function useAuth(automaticRedirect: boolean = true) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const activeIdentity = useRef<string | null>(null);

  // Active inactivity monitoring when authenticated
  useInactivityTimer(Boolean(user && token));

  const checkAuth = useCallback(async () => {
    // Check if session has timed out due to 10+ minutes of inactivity
    if (isSessionInactive()) {
      markSessionExpired();
      if (automaticRedirect) {
        router.replace("/login?expired=true");
      }
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    const storedToken = getAccessToken();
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
        clearAllSessions(false);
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
    
    // Also listen for custom auth events
    window.addEventListener(PRIMARY_AUTH_EVENT, handleStorage);
    window.addEventListener(ADMIN_AUTH_EVENT, handleStorage);

    return () => {
      window.clearTimeout(authCheckTimeout);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(PRIMARY_AUTH_EVENT, handleStorage);
      window.removeEventListener(ADMIN_AUTH_EVENT, handleStorage);
    };
  }, [checkAuth]);

  const logout = async () => {
    try {
      const refreshToken = getRefreshToken();
      // Call backend logout to invalidate the session server-side
      await api.post("/users/logout", { refreshToken }).catch(() => {});
    } finally {
      clearAllSessions(false);
      queryClient.clear();
      window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
      window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
      router.replace("/login");
    }
  };

  return { user, token, loading, logout, checkAuth };
}
