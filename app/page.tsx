"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  clearAdminSession,
  clearPrimarySession,
  getAuthenticatedHomeRoute,
  PRIMARY_TOKEN_KEY,
  PRIMARY_USER_KEY,
  readStoredUser,
  isSessionInactive,
  markSessionExpired,
} from "@/app/utils/session";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // If user has been inactive for > 10 minutes, redirect to login with expired notice
    if (isSessionInactive()) {
      markSessionExpired();
      router.replace("/login?expired=true");
      return;
    }

    const token = localStorage.getItem(PRIMARY_TOKEN_KEY);
    const user = readStoredUser(localStorage.getItem(PRIMARY_USER_KEY));

    if (!token || !user) {
      clearPrimarySession(false);
      clearAdminSession(false);
      router.replace("/login");
      return;
    }

    router.replace(getAuthenticatedHomeRoute(user.role));
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
