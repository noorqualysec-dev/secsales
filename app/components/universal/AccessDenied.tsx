"use client";

import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export function AccessDenied({
  moduleName = "this page",
  roleName = "your current role",
}: {
  moduleName?: string;
  roleName?: string;
}) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
      <div className="w-14 h-14 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-center mb-4 text-rose-600 shadow-sm">
        <ShieldAlert size={28} />
      </div>
      <h2 className="text-xl font-bold text-slate-900 tracking-tight mb-2">
        Access Restricted
      </h2>
      <p className="text-slate-600 text-sm max-w-md mx-auto mb-6 leading-relaxed">
        You do not have permission to access <span className="font-semibold text-slate-800">{moduleName}</span> with {roleName}. If you need access, please contact your system administrator.
      </p>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl shadow-sm shadow-primary/20 transition-colors"
      >
        <ArrowLeft size={15} /> Return to Dashboard
      </Link>
    </div>
  );
}
