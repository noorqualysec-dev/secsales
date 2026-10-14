"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Users2,
  Database,
  FileCheck,
  ListTodo,
  ChevronRight,
  ShieldCheck,
  UserCircle,
  BarChart3,
  Building2,
} from "lucide-react";
import type { AppRole } from "@/app/utils/permissions";

interface AdminSidebarProps {
  onClose?: () => void;
  role?: AppRole | null;
  userName?: string;
  userEmail?: string;
}

type NavItem = {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  requiresAdmin?: boolean;
};

const navItems: NavItem[] = [
  { name: "Overview",      href: "/admin/dashboard",   icon: LayoutDashboard },
  { name: "Activities",    href: "/admin/activities",  icon: ListTodo },
  { name: "Lead Kanban",   href: "/admin/kanban",      icon: LayoutDashboard },
  { name: "All Leads",     href: "/admin/leads",       icon: Database },
  { name: "All Proposals", href: "/admin/proposals",   icon: FileCheck },
  { name: "Companies",     href: "/admin/companies",   icon: Building2 },
  { name: "Analytics",     href: "/admin/analytics",   icon: BarChart3 },
  { name: "Manage Users",  href: "/admin/users",       icon: Users, requiresAdmin: true },
  { name: "Team",          href: "/admin/team",        icon: Users2 },
];

export function AdminSidebar({ onClose, role, userName, userEmail }: AdminSidebarProps) {
  const pathname = usePathname();
  const showManagerSalesTools = role === "manager";
  const visibleNavItems = navItems.filter((item) => !item.requiresAdmin || role === "admin");

  return (
    <aside className="w-[232px] h-full bg-white text-slate-700 flex flex-col shrink-0 border-r border-slate-200">
      <div className="h-14 px-4 border-b border-slate-100 flex items-center">
        <Link href="/admin/dashboard" className="flex items-center gap-3 group">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <ShieldCheck className="text-white w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm leading-tight tracking-tight text-slate-900">SecSales <span className="font-normal text-slate-500">CRM</span></span>
            <span className="text-[10px] text-slate-400 font-medium">Management workspace</span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-2.5 space-y-1 custom-scrollbar">
        {visibleNavItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center justify-between px-2.5 py-2 rounded-md transition-colors group ${isActive
                  ? "bg-indigo-50 text-indigo-700 font-medium"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
                }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${isActive ? "text-indigo-600" : "text-slate-400"
                    }`}
                />
                <span className="text-[13px]">{item.name}</span>
              </div>
              {isActive && <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />}
            </Link>
          );
        })}

        {showManagerSalesTools && (
          <div className="pt-3 mt-2 border-t border-slate-100 space-y-1">
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              Sales Workspace
            </p>
            <Link
              href="/leads"
              onClick={onClose}
              className={`flex items-center justify-between px-2.5 py-2 rounded-md transition-colors group ${
                pathname === "/leads" || pathname.startsWith("/leads/")
                  ? "bg-indigo-50 text-indigo-700 font-medium"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className={`w-4 h-4 ${pathname === "/leads" || pathname.startsWith("/leads/") ? "text-indigo-600" : "text-slate-400"}`} />
                <span className="text-[13px]">My Leads</span>
              </div>
              {(pathname === "/leads" || pathname.startsWith("/leads/")) && <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />}
            </Link>
            <Link
              href="/proposals"
              onClick={onClose}
              className={`flex items-center justify-between px-2.5 py-2 rounded-md transition-colors group ${
                pathname === "/proposals" || pathname.startsWith("/proposals/")
                  ? "bg-indigo-50 text-indigo-700 font-medium"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
              }`}
            >
              <div className="flex items-center gap-3">
                <FileCheck className={`w-4 h-4 ${pathname === "/proposals" || pathname.startsWith("/proposals/") ? "text-indigo-600" : "text-slate-400"}`} />
                <span className="text-[13px]">My Proposals</span>
              </div>
              {(pathname === "/proposals" || pathname.startsWith("/proposals/")) && <ChevronRight className="w-3.5 h-3.5 text-indigo-400" />}
            </Link>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-slate-100">
        <div className="p-2 rounded-lg flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-50 rounded-full flex items-center justify-center border border-indigo-100">
            <UserCircle size={17} className="text-indigo-600" />
          </div>
          <div className="flex flex-col truncate min-w-0">
            <span className="text-xs font-semibold text-slate-800 truncate">{userName || "Signed-in user"}</span>
            <span className="text-[10px] text-slate-500 font-medium truncate">{userEmail || role || "Account"}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
