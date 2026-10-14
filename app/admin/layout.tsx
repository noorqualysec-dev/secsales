"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const adminToUniformMap: Record<string, string> = {
  "/admin": "/dashboard",
  "/admin/dashboard": "/dashboard",
  "/admin/analytics": "/analytics",
  "/admin/team": "/team",
  "/admin/teams": "/team",
  "/admin/kanban": "/kanban",
  "/admin/leads": "/leads",
  "/admin/proposals": "/proposals",
  "/admin/companies": "/companies",
  "/admin/users": "/users",
  "/admin/profile": "/profile",
  "/admin/activities": "/activities",
};

export default function AdminLegacyRedirectLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const matched = Object.entries(adminToUniformMap).find(
      ([adminPath]) => pathname === adminPath || pathname.startsWith(`${adminPath}/`)
    );

    if (matched) {
      const [adminPath, uniformPath] = matched;
      const suffix = pathname.slice(adminPath.length);
      router.replace(`${uniformPath}${suffix}`);
    } else {
      router.replace("/dashboard");
    }
  }, [pathname, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 animate-pulse">Redirecting to uniform workspace…</p>
      </div>
    </div>
  );
}
