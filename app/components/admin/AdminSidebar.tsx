"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Users2,
  Database,
  FileCheck,
  ChevronRight,
  ShieldCheck,
  UserCircle,
  BarChart3,
  Building2,
  Kanban,
  ListTodo,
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
  { name: "Dashboard",   href: "/admin/dashboard", icon: LayoutDashboard },
  { name: "Activities",  href: "/admin/activities", icon: ListTodo },
  { name: "Analytics",   href: "/admin/analytics", icon: BarChart3 },
  { name: "Teams",       href: "/admin/team",      icon: Users2 },
  { name: "Lead Kanban", href: "/admin/kanban",    icon: Kanban },
  { name: "All Leads",   href: "/admin/leads",     icon: Database },
  { name: "All Proposal", href: "/admin/proposals", icon: FileCheck },
  { name: "Company",     href: "/admin/companies", icon: Building2 },
  { name: "Manage User", href: "/admin/users",     icon: Users, requiresAdmin: true },
];

export function AdminSidebar({ onClose, role, userName, userEmail }: AdminSidebarProps) {
  const pathname = usePathname();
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
      </nav>

      <div className="p-3 border-t border-slate-100">
        <Link
          href="/admin/profile"
          onClick={onClose}
          className={`p-2 rounded-lg flex items-center justify-between gap-2.5 transition-colors group cursor-pointer ${
            pathname === "/admin/profile"
              ? "bg-indigo-50 border border-indigo-100"
              : "hover:bg-slate-50 border border-transparent"
          }`}
          title="View account profile"
        >
          <div className="flex items-center gap-2.5 truncate min-w-0">
            <div className="w-8 h-8 bg-indigo-50 rounded-full flex items-center justify-center border border-indigo-100 group-hover:border-indigo-200 shrink-0">
              <UserCircle size={17} className="text-indigo-600" />
            </div>
            <div className="flex flex-col truncate min-w-0">
              <span className="text-xs font-semibold text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                {userName || "Signed-in user"}
              </span>
              <span className="text-[10px] text-slate-500 font-medium truncate">
                {userEmail || role || "Account"}
              </span>
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 shrink-0 transition-colors" />
        </Link>
      </div>
    </aside>
  );
}
