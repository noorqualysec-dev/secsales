"use client";

import * as React from "react";
import { LucideIcon, Inbox } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/app/utils/cn";

export interface EmptyStateProps {
  icon?: LucideIcon | React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const IconComponent = icon as LucideIcon | undefined;
  const isComponent = typeof icon === "function";

  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-slate-200 bg-white p-8 sm:p-12 text-center flex flex-col items-center justify-center animate-fade-in",
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mb-4 shadow-2xs">
        {icon ? (
          isComponent && IconComponent ? (
            <IconComponent className="w-6 h-6 text-slate-400" />
          ) : (
            (icon as React.ReactNode)
          )
        ) : (
          <Inbox className="w-6 h-6 text-slate-400" />
        )}
      </div>

      <h4 className="text-base font-semibold text-slate-800">{title}</h4>
      {description && (
        <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5 leading-relaxed">
          {description}
        </p>
      )}

      {(action || secondaryAction) && (
        <div className="flex items-center gap-2.5 mt-2">
          {action && (
            <Button
              onClick={action.onClick}
              leftIcon={action.icon}
              size="sm"
            >
              {action.label}
            </Button>
          )}
          {secondaryAction && (
            <Button
              variant="outline"
              size="sm"
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
