"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  clearAdminSession,
  clearPrimarySession,
  getAuthenticatedHomeRoute,
  PRIMARY_TOKEN_KEY,
  PRIMARY_USER_KEY,
  readStoredUser,
} from "@/app/utils/session";

export default function AdminEntryRedirect() {
  const router = useRouter();

  useEffect(() => {
    const token =
      localStorage.getItem(ADMIN_TOKEN_KEY) ??
      localStorage.getItem(PRIMARY_TOKEN_KEY);
    const user =
      readStoredUser(localStorage.getItem(ADMIN_USER_KEY)) ??
      readStoredUser(localStorage.getItem(PRIMARY_USER_KEY));

    if (token && user) {
      router.replace(getAuthenticatedHomeRoute(user.role));
      return;
    }

    clearAdminSession(false);
    clearPrimarySession(false);
    router.replace("/login");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
    </div>
  );
}
