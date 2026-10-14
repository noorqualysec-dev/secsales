"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@/app/types";
import { canAccessAdminPortal } from "@/app/utils/permissions";
import {
  ADMIN_AUTH_EVENT,
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  PRIMARY_AUTH_EVENT,
  PRIMARY_TOKEN_KEY,
  PRIMARY_USER_KEY,
  clearAdminSession,
  clearPrimarySession,
  getAuthenticatedHomeRoute,
  persistAdminSession,
  readStoredUser,
} from "@/app/utils/session";

// This hook uses separate storage keys to prevent session bleeding between Admin and Sales portals
export function useAdminAuth(automaticRedirect: boolean = true) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const activeIdentity = useRef<string | null>(null);

  const applySession = useCallback((nextToken: string, nextUser: User) => {
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const checkAuth = useCallback(async () => {
    const storedAdminToken = localStorage.getItem(ADMIN_TOKEN_KEY);
    const storedAdminUser = readStoredUser(localStorage.getItem(ADMIN_USER_KEY));

    if (storedAdminToken && storedAdminUser && canAccessAdminPortal(storedAdminUser.role)) {
      const nextIdentity = `${storedAdminToken}:${storedAdminUser._id}`;
      if (activeIdentity.current !== nextIdentity && activeIdentity.current !== null) {
        await queryClient.cancelQueries();
        queryClient.clear();
      }
      activeIdentity.current = nextIdentity;
      applySession(storedAdminToken, storedAdminUser);
      return;
    }

    if (storedAdminToken || localStorage.getItem(ADMIN_USER_KEY)) {
      clearAdminSession(false);
    }

    const storedPrimaryToken = localStorage.getItem(PRIMARY_TOKEN_KEY);
    const storedPrimaryUser = readStoredUser(localStorage.getItem(PRIMARY_USER_KEY));

    if (storedPrimaryToken && storedPrimaryUser) {
      if (!canAccessAdminPortal(storedPrimaryUser.role)) {
        if (activeIdentity.current !== null) {
          await queryClient.cancelQueries();
          queryClient.clear();
        }
        activeIdentity.current = null;
        setUser(null);
        setToken(null);
        setLoading(false);
        if (automaticRedirect) {
          router.replace(getAuthenticatedHomeRoute(storedPrimaryUser.role));
        }
        return;
      }

      const nextIdentity = `${storedPrimaryToken}:${storedPrimaryUser._id}`;
      if (activeIdentity.current !== nextIdentity && activeIdentity.current !== null) {
        await queryClient.cancelQueries();
        queryClient.clear();
      }
      activeIdentity.current = nextIdentity;
      persistAdminSession(storedPrimaryToken, storedPrimaryUser, false);
      applySession(storedPrimaryToken, storedPrimaryUser);
      return;
    }

    if (storedPrimaryToken || localStorage.getItem(PRIMARY_USER_KEY)) {
      clearPrimarySession(false);
    }

    if (activeIdentity.current !== null) {
      await queryClient.cancelQueries();
      queryClient.clear();
    }
    activeIdentity.current = null;

    if (automaticRedirect && pathname !== "/admin") {
      router.replace("/login");
    }

    setUser(null);
    setToken(null);
    setLoading(false);
  }, [automaticRedirect, applySession, pathname, queryClient, router]);

  useEffect(() => {
    let authCheckTimeout = 0;
    const scheduleAuthCheck = () => {
      window.clearTimeout(authCheckTimeout);
      authCheckTimeout = window.setTimeout(checkAuth, 0);
    };

    scheduleAuthCheck();

    const handleStorage = () => scheduleAuthCheck();
    window.addEventListener("storage", handleStorage);
    window.addEventListener(ADMIN_AUTH_EVENT, handleStorage);
    window.addEventListener(PRIMARY_AUTH_EVENT, handleStorage);

    return () => {
      window.clearTimeout(authCheckTimeout);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(ADMIN_AUTH_EVENT, handleStorage);
      window.removeEventListener(PRIMARY_AUTH_EVENT, handleStorage);
    };
  }, [checkAuth]);

  const logout = () => {
    clearAdminSession(false);
    clearPrimarySession(false);
    queryClient.clear();
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
    window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
    router.replace("/admin");
  };

  return { user, token, loading, logout, checkAuth };
}
