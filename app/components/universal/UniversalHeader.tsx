"use client";

import Link from "next/link";
import { LogOut, ShieldCheck, Menu } from "lucide-react";
import type { User } from "@/app/types";

interface UniversalHeaderProps {
  pageTitle: string;
  user?: User | null;
  onMenuClick?: () => void;
  onLogout: () => void;
}

export function UniversalHeader({
  pageTitle,
  user,
  onMenuClick,
  onLogout,
}: UniversalHeaderProps) {
  const role = user?.role;
  const roleLabel =
    role === "admin"
      ? "Administrator"
      : role === "manager"
      ? "Manager"
      : "Sales Rep";

  const roleBadgeStyle =
    role === "admin"
      ? "bg-purple-50 text-purple-700 border-purple-200"
      : role === "manager"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";

  return (
    <header className="h-14 border-b border-slate-200 flex items-center justify-between px-4 sm:px-5 shrink-0 bg-white z-20 select-none">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
        >
          <Menu size={18} />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <ShieldCheck size={15} className="text-indigo-600" />
          </div>
          <h1 className="text-sm font-semibold text-slate-900 tracking-tight">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          title="View account profile"
          className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg hover:bg-slate-50 transition-colors group cursor-pointer"
        >
          {user?.name && (
            <span className="text-xs font-semibold text-slate-700 group-hover:text-indigo-600 max-w-[150px] truncate transition-colors">
              {user.name}
            </span>
          )}
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase border ${roleBadgeStyle}`}
          >
            {roleLabel}
          </span>
        </Link>

        <div className="h-4 w-px bg-slate-200 hidden sm:block" />

        <button
          onClick={onLogout}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
          title="Sign out of account"
        >
          <LogOut size={14} />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
