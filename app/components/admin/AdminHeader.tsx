"use client";

import Link from "next/link";
import { LogOut, ShieldCheck, Menu } from "lucide-react";

interface AdminHeaderProps {
  pageTitle: string;
  role?: string | null;
  userName?: string | null;
  onMenuClick?: () => void;
  onLogout: () => void;
}

export function AdminHeader({ pageTitle, role, userName, onMenuClick, onLogout }: AdminHeaderProps) {
  const roleLabel = role === "admin" ? "Administrator" : role === "manager" ? "Manager" : "Management";

  return (
    <header className="h-14 border-b border-slate-200 flex items-center justify-between px-4 sm:px-5 shrink-0 bg-white z-20">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="lg:hidden p-2 rounded-md text-slate-500 hover:bg-slate-100 transition-colors"
        >
          <Menu size={18} />
        </button>
        
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <ShieldCheck size={15} className="text-indigo-600" />
          </div>
          <h1 className="text-sm font-semibold text-slate-900 tracking-tight">{pageTitle}</h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <Link
          href="/admin/profile"
          title="View account profile"
          className="hidden sm:flex items-center gap-2 px-2 py-1 -my-1 rounded-md hover:bg-slate-50 transition-colors group cursor-pointer"
        >
          {userName && (
            <span className="text-xs font-medium text-slate-700 group-hover:text-indigo-600 max-w-[140px] truncate transition-colors">
              {userName}
            </span>
          )}
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-indigo-50 text-indigo-700 border border-indigo-100 group-hover:border-indigo-200 transition-colors">
            {roleLabel}
          </span>
        </Link>
        <div className="h-4 w-px bg-slate-200 hidden sm:block" />
        <button
          onClick={onLogout}
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
          title="Sign out"
        >
          <LogOut size={14} />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
}
