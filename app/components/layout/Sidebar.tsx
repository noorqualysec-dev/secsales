"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, FileText, ListTodo, X, Building2, Kanban, UserCircle } from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/activities", label: "Activities", icon: ListTodo },
  { href: "/kanban", label: "Lead kanban", icon: Kanban },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/proposals", label: "Proposal", icon: FileText },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/profile", label: "My Profile", icon: UserCircle },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex flex-col h-full bg-white text-slate-700 w-[232px] shrink-0 border-r border-slate-200">
      <div className="flex items-center justify-between px-4 h-14 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="white">
              <path d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-semibold text-sm tracking-tight text-slate-900">SecSales <span className="font-normal text-slate-500">CRM</span></span>
        </div>
        {onClose && (
          <button onClick={onClose} aria-label="Close navigation" className="lg:hidden text-slate-400 hover:text-slate-700 transition-colors">
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400 px-2.5 mb-2">Workspace</p>
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors ${
                isActive
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-slate-100">
        <p className="text-[10px] text-slate-400">SecSales CRM · Internal workspace</p>
      </div>
    </aside>
  );
}
