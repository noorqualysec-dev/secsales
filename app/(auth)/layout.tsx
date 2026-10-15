import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[420px] relative">
        <div className="flex justify-center mb-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center shadow-sm shadow-primary/20">
              <ShieldCheck className="text-white w-5 h-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-slate-900">
              SecSales <span className="font-normal text-slate-500">CRM</span>
            </span>
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
