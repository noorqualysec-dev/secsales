"use client";

import * as React from "react";
import { cn } from "@/app/utils/cn";

export interface TabItem {
  id: string;
  label: React.ReactNode;
  count?: number | string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  variant?: "pill" | "underline" | "contained";
  size?: "sm" | "default";
  className?: string;
}

export function Tabs({
  tabs,
  activeTab,
  onChange,
  variant = "pill",
  size = "default",
  className,
}: TabsProps) {
  if (variant === "underline") {
    return (
      <div className={cn("border-b border-slate-200 flex items-center gap-6", className)}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && onChange(tab.id)}
              disabled={tab.disabled}
              className={cn(
                "relative pb-2.5 font-medium transition-colors flex items-center gap-2 select-none",
                size === "sm" ? "text-xs" : "text-[13px]",
                isActive
                  ? "text-primary font-semibold"
                  : "text-slate-500 hover:text-slate-800",
                tab.disabled && "opacity-50 cursor-not-allowed"
              )}
            >
              {tab.icon && <span className="inline-flex shrink-0">{tab.icon}</span>}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-semibold",
                    isActive
                      ? "bg-primary-light text-primary"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {tab.count}
                </span>
              )}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === "contained") {
    return (
      <div
        className={cn(
          "inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/60 gap-1",
          className
        )}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && onChange(tab.id)}
              disabled={tab.disabled}
              className={cn(
                "flex items-center gap-1.5 rounded-lg font-medium transition-all select-none",
                size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-[13px]",
                isActive
                  ? "bg-white text-primary shadow-2xs font-semibold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/50",
                tab.disabled && "opacity-50 cursor-not-allowed"
              )}
            >
              {tab.icon && <span className="inline-flex shrink-0">{tab.icon}</span>}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "px-1.5 py-0.2 rounded-full text-[10px] font-semibold",
                    isActive
                      ? "bg-primary-light text-primary"
                      : "bg-slate-200 text-slate-700"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Pill variant (default)
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            onClick={() => !tab.disabled && onChange(tab.id)}
            disabled={tab.disabled}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border font-medium transition-all select-none",
              size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-[13px]",
              isActive
                ? "bg-primary-light border-primary/25 text-primary font-semibold shadow-2xs"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              tab.disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            {tab.icon && <span className="inline-flex shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-semibold",
                  isActive
                    ? "bg-primary/15 text-primary"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
