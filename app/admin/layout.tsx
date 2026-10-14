"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminSidebar } from "@/app/components/admin/AdminSidebar";
import { AdminHeader } from "@/app/components/admin/AdminHeader";
import { useAdminAuth } from "@/app/hooks/useAdminAuth";
import { ShieldAlert } from "lucide-react";
import { canAccessAdminPortal, canManageUsers } from "@/app/utils/permissions";

const adminPageTitles: Record<string, string> = {
  "/admin/dashboard": "Dashboard",
  "/admin/analytics": "Analytics",
  "/admin/tasks": "Task Management",
  "/admin/kanban": "Lead Kanban",
  "/admin/users": "User Management",
  "/admin/leads": "System-wide Leads",
  "/admin/companies": "Company Accounts",
  "/admin/proposals": "Financial Monitoring",
  "/admin/team": "Team Performance",
  "/admin/profile": "Account Profile",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAdminAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isUserManagementRoute = pathname === "/admin/users" || pathname.startsWith("/admin/users/");

  useEffect(() => {
    if (!loading && (!user || !canAccessAdminPortal(user.role))) {
      if (pathname !== "/admin" && user) {
        router.replace("/dashboard");
      }
    }
  }, [user, loading, pathname, router]);

  useEffect(() => {
    if (!loading && user && isUserManagementRoute && !canManageUsers(user.role)) {
      router.replace("/admin/dashboard");
    }
  }, [loading, user, isUserManagementRoute, router]);

  if (pathname === "/admin") {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 gap-3">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 text-xs animate-pulse">Checking your session…</p>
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

  if (user && !canAccessAdminPortal(user.role)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="w-12 h-12 bg-rose-50 border border-rose-100 rounded-xl flex items-center justify-center mb-4">
          <ShieldAlert className="text-rose-600 w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Restricted area</h2>
        <p className="text-slate-500 text-[13px] max-w-sm mx-auto mb-5">
          Your <span className="font-medium text-slate-700">{user.role}</span> account cannot access this workspace.
        </p>
        <button
          onClick={() => {
            logout();
            router.push("/admin");
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition"
        >
          Logout & Try Again
        </button>
      </div>
    );
  }

  if (user && isUserManagementRoute && !canManageUsers(user.role)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="w-12 h-12 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-center mb-4">
          <ShieldAlert className="text-amber-600 w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Administrator access required</h2>
        <p className="text-slate-500 text-[13px] max-w-sm mx-auto mb-5">
          User management is available only to administrators.
        </p>
        <button
          onClick={() => router.replace("/admin/dashboard")}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition"
        >
          Return To Dashboard
        </button>
      </div>
    );
  }

  const pageTitle = pathname.startsWith("/admin/team/")
    ? "Sales Rep Performance Profile"
    : adminPageTitles[pathname] ?? "Admin Panel";

  return (
    <div className="flex h-dvh bg-slate-50 overflow-hidden antialiased">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 z-30 lg:hidden transition-all duration-200"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 transform transition-all duration-300 ease-in-out lg:relative lg:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <AdminSidebar
          role={user?.role}
          userName={user?.name}
          userEmail={user?.email}
          onClose={() => setIsSidebarOpen(false)}
        />
      </aside>

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden relative">
        <AdminHeader
          pageTitle={pageTitle}
          role={user?.role}
          userName={user?.name}
          onMenuClick={() => setIsSidebarOpen(true)}
          onLogout={() => {
            logout();
            router.push("/admin");
          }}
        />

        <main className={`flex-1 relative ${pathname === "/admin/kanban" ? "min-h-0 overflow-hidden p-0" : "overflow-y-auto p-4 sm:p-5 custom-scrollbar"}`}>
          <div className={pathname === "/admin/kanban" ? "h-full min-h-0" : "mx-auto max-w-[1440px] animate-fade-in-up"}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
