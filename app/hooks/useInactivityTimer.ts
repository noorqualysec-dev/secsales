"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/app/services/api";
import {
  isSessionInactive,
  recordActivity,
  markSessionExpired,
  getRefreshToken,
  PRIMARY_TOKEN_KEY,
  LAST_ACTIVITY_KEY,
  INACTIVITY_TIMEOUT_MS,
} from "@/app/utils/session";

/**
 * Monitors user activity and automatically invalidates the session and redirects to
 * /login?expired=true when inactivity exceeds the configured timeout (10 minutes).
 */
export function useInactivityTimer(enabled: boolean = true) {
  const router = useRouter();
  const isExpiringRef = useRef(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const handleExpire = async () => {
      if (isExpiringRef.current) return;
      isExpiringRef.current = true;

      try {
        const refreshToken = getRefreshToken();
        if (refreshToken) {
          // Notify backend in the background (best effort)
          api.post("/users/logout", { refreshToken }).catch(() => {});
        }
      } catch {}

      markSessionExpired();

      // Smooth client redirect if possible, fallback to hard reload if needed
      try {
        router.replace("/login?expired=true");
      } catch {
        window.location.href = "/login?expired=true";
      }
    };

    // 1. Initial check on mount
    if (isSessionInactive()) {
      handleExpire();
      return;
    }

    // 2. Throttled activity listener for user interactions
    const onUserActivity = () => {
      if (isExpiringRef.current) return;
      recordActivity();
    };

    const activityEvents = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ];

    activityEvents.forEach((event) => {
      window.addEventListener(event, onUserActivity, { passive: true });
    });

    // 3. Document visibility & window focus change
    // When the user switches back to this tab/window, immediately check if 10 mins passed
    const onVisibilityOrFocus = () => {
      if (isExpiringRef.current) return;
      if (isSessionInactive()) {
        handleExpire();
      } else {
        recordActivity();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);

    // 4. Cross-tab synchronization via localStorage events
    const onStorage = (e: StorageEvent) => {
      if (isExpiringRef.current) return;
      // If token removed in another tab (e.g. expired or logged out), redirect
      if (e.key === PRIMARY_TOKEN_KEY && !e.newValue) {
        handleExpire();
      }
    };
    window.addEventListener("storage", onStorage);

    // 5. Periodic polling interval (every 5 seconds) to catch idle timeouts while tab is open
    const intervalId = window.setInterval(() => {
      if (isExpiringRef.current) return;
      if (isSessionInactive()) {
        handleExpire();
      }
    }, 5000);

    return () => {
      activityEvents.forEach((event) => {
        window.removeEventListener(event, onUserActivity);
      });
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(intervalId);
    };
  }, [enabled, router]);
}
