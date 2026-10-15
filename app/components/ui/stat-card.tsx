"use client";

import * as React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/app/utils/cn";

export interface StatCardProps {
  title: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  trend?: {
    value: string | number;
    isPositive?: boolean;
    label?: string;
  };
  description?: string;
  badge?: string;
  color?: "primary" | "indigo" | "emerald" | "amber" | "rose" | "sky" | "slate";
  className?: string;
  onClick?: () => void;
}

const colorStyles = {
  primary: {
    iconBg: "bg-primary-light text-primary border-primary/20",
    accent: "text-primary",
  },
  indigo: {
    iconBg: "bg-primary-light text-primary border-primary/20",
    accent: "text-primary",
  },
  emerald: {
    iconBg: "bg-emerald-50 text-emerald-600 border-emerald-100",
    accent: "text-emerald-600",
  },
  amber: {
    iconBg: "bg-amber-50 text-amber-600 border-amber-100",
    accent: "text-amber-600",
  },
  rose: {
    iconBg: "bg-rose-50 text-rose-600 border-rose-100",
    accent: "text-rose-600",
  },
  sky: {
    iconBg: "bg-sky-50 text-sky-600 border-sky-100",
    accent: "text-sky-600",
  },
  slate: {
    iconBg: "bg-slate-100 text-slate-600 border-slate-200",
    accent: "text-slate-600",
  },
};

export function StatCard({
  title,
  value,
  icon,
  trend,
  description,
  badge,
  color = "primary",
  className,
  onClick,
}: StatCardProps) {
  const scheme = colorStyles[color];

  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-all duration-150 relative overflow-hidden flex flex-col justify-between",
        onClick && "cursor-pointer hover:border-slate-300 hover:shadow-xs",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            {title}
          </p>
          <div className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            {value}
          </div>
        </div>

        {icon && (
          <div
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center border shrink-0",
              scheme.iconBg
            )}
          >
            {icon}
          </div>
        )}
      </div>

      {(trend || description || badge) && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          {trend ? (
            <div className="flex items-center gap-1.5 font-medium">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-semibold",
                  trend.isPositive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                )}
              >
                {trend.isPositive ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {trend.value}
              </span>
              {trend.label && <span className="text-slate-500">{trend.label}</span>}
            </div>
          ) : description ? (
            <span className="text-slate-500">{description}</span>
          ) : null}

          {badge && (
            <span className="ml-auto text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
