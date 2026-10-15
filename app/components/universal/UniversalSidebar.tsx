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
  ScrollText,
  X,
} from "lucide-react";
import { useRBAC } from "@/app/core/rbac/RBACContext";
import type { User } from "@/app/types";

interface UniversalSidebarProps {
  onClose?: () => void;
  user?: User | null;
}

export type NavItemConfig = {
  id: string; // Used for RBAC module checks
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
};

// Exact requested organization & labels with Activities:
export const UNIVERSAL_NAV_ITEMS: NavItemConfig[] = [
  { id: "dashboard",  name: "Dashboard",   href: "/dashboard",  icon: LayoutDashboard },
  { id: "analytics",  name: "Analytics",   href: "/analytics",  icon: BarChart3 },
  { id: "teams",      name: "Teams",       href: "/team",       icon: Users2 },
  { id: "activities", name: "Activities",  href: "/activities", icon: ListTodo },
  { id: "kanban",     name: "Lead Kanban", href: "/kanban",     icon: Kanban },
  { id: "leads",      name: "All Leads",   href: "/leads",      icon: Database },
  { id: "proposals",  name: "All Proposal", href: "/proposals", icon: FileCheck },
  { id: "companies",  name: "Company",     href: "/companies",  icon: Building2 },
  { id: "users",      name: "Manage User", href: "/users",      icon: Users },
  { id: "logs",       name: "Audit Logs",  href: "/logs",       icon: ScrollText },
];

export function UniversalSidebar({ onClose, user }: UniversalSidebarProps) {
  const pathname = usePathname();
  const { canAccessModule } = useRBAC();

  // Dynamically filter navigation items based on DB-driven RBAC permissions
  const visibleItems = UNIVERSAL_NAV_ITEMS.filter((item) => canAccessModule(item.id));

  return (
    <aside className="w-[236px] h-full bg-white text-slate-700 flex flex-col shrink-0 border-r border-slate-200 select-none">
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-slate-100 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-xs">
            <ShieldCheck className="text-white w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm leading-tight tracking-tight text-slate-900">
              SecSales <span className="font-normal text-slate-500">CRM</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Enterprise portal</span>
          </div>
        </Link>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-md transition-colors"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto p-2.5 space-y-1 custom-scrollbar">
        {visibleItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(`${item.href}/`)) ||
            (item.href === "/team" && pathname.startsWith("/teams"));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center justify-between px-2.5 py-2 rounded-lg transition-all group ${
                isActive
                  ? "bg-primary-light text-primary font-semibold shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? "text-primary" : "text-slate-400 group-hover:text-slate-600"
                  }`}
                />
                <span className="text-[13px]">{item.name}</span>
              </div>
              {isActive && <ChevronRight className="w-3.5 h-3.5 text-primary" />}
            </Link>
          );
        })}
      </nav>

      {/* User Footer Card */}
      <div className="p-3 border-t border-slate-100">
        <Link
          href="/profile"
          onClick={onClose}
          className={`p-2 rounded-xl flex items-center justify-between gap-2.5 transition-colors group cursor-pointer ${
            pathname === "/profile"
              ? "bg-primary-light border border-primary/20"
              : "hover:bg-slate-50 border border-transparent"
          }`}
          title="View account profile"
        >
          <div className="flex items-center gap-2.5 truncate min-w-0">
            <div className="w-8 h-8 bg-primary-light rounded-full flex items-center justify-center border border-primary/20 shrink-0">
              <UserCircle size={18} className="text-primary" />
            </div>
            <div className="flex flex-col truncate min-w-0">
              <span className="text-xs font-semibold text-slate-800 truncate group-hover:text-primary transition-colors">
                {user?.name || "Signed-in user"}
              </span>
              <span className="text-[10px] text-slate-500 font-medium truncate">
                {user?.email || user?.role || "Account"}
              </span>
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary shrink-0 transition-colors" />
        </Link>
      </div>
    </aside>
  );
}
