"use client";

import { useAuth } from "@/app/hooks/useAuth";
import { UniversalShell } from "@/app/components/universal/UniversalShell";
import { RBACProvider } from "@/app/core/rbac/RBACContext";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <RBACProvider user={user}>
      <UniversalShell user={user}>
        {children}
      </UniversalShell>
    </RBACProvider>
  );
}
