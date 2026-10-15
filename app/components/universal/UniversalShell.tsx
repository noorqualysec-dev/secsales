"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { UniversalSidebar } from "./UniversalSidebar";
import { UniversalHeader } from "./UniversalHeader";
import { AccessDenied } from "./AccessDenied";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import { clearPrimarySession, clearAdminSession } from "@/app/utils/session";
import type { User } from "@/app/types";

// Page Title Mapping
const PAGE_TITLES: Record<string, { title: string; moduleId?: string }> = {
  "/dashboard":   { title: "Dashboard",       moduleId: "dashboard" },
  "/analytics":   { title: "Analytics",       moduleId: "analytics" },
  "/team":        { title: "Team Performance", moduleId: "teams" },
  "/teams":       { title: "Team Performance", moduleId: "teams" },
  "/kanban":      { title: "Lead Kanban",     moduleId: "kanban" },
  "/leads":       { title: "All Leads",       moduleId: "leads" },
  "/proposals":   { title: "All Proposal",    moduleId: "proposals" },
  "/companies":   { title: "Company",         moduleId: "companies" },
  "/users":       { title: "Manage User",     moduleId: "users" },
  "/profile":     { title: "My Profile",      moduleId: "profile" },
  "/activities":  { title: "Activities",      moduleId: "activities" },
  "/logs":        { title: "Audit Logs",      moduleId: "logs" },
};

export function UniversalShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user: User | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { canAccessModule } = useRBAC();

  const handleLogout = () => {
    clearPrimarySession(true);
    clearAdminSession(true);
    router.push("/login");
  };

  // Determine current page title and moduleId
  const matchedRoute = Object.entries(PAGE_TITLES).find(([route]) =>
    pathname === route || pathname.startsWith(`${route}/`)
  );
  const pageTitle = matchedRoute ? matchedRoute[1].title : "SecSales CRM";
  const moduleId = matchedRoute ? matchedRoute[1].moduleId : undefined;

  // Enforce DB-driven RBAC on the current page route
  const isAuthorized = !moduleId || canAccessModule(moduleId);

  return (
    <div className="flex h-dvh bg-slate-50 overflow-hidden antialiased">
      {/* Mobile Drawer Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/25 z-40 lg:hidden transition-opacity backdrop-blur-2xs"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar (Desktop fixed + Mobile slideout) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <UniversalSidebar user={user} onClose={() => setIsSidebarOpen(false)} />
      </aside>

      {/* Main Container */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden relative">
        <UniversalHeader
          pageTitle={pageTitle}
          user={user}
          onMenuClick={() => setIsSidebarOpen(true)}
          onLogout={handleLogout}
        />

        <main
          className={`flex-1 relative ${
            pathname === "/kanban"
              ? "min-h-0 overflow-hidden p-0"
              : "overflow-y-auto p-4 sm:p-5 custom-scrollbar"
          }`}
        >
          {isAuthorized ? (
            <div
              className={
                pathname === "/kanban"
                  ? "h-full min-h-0"
                  : "mx-auto max-w-[1440px] animate-fade-in-up"
              }
            >
              {children}
            </div>
          ) : (
            <AccessDenied moduleName={pageTitle} roleName={user?.role} />
          )}
        </main>
      </div>
    </div>
  );
}
