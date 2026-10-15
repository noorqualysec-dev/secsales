"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/app/utils/cn";

export const badgeVariants = cva(
  "inline-flex items-center font-medium rounded-full transition-colors select-none",
  {
    variants: {
      variant: {
        default: "bg-primary-light text-primary border border-primary/20",
        primary: "bg-primary text-white",
        secondary: "bg-slate-100 text-slate-700 border border-slate-200/60",
        neutral: "bg-slate-50 text-slate-600 border border-slate-200",
        success: "bg-emerald-50 text-emerald-700 border border-emerald-200/60",
        warning: "bg-amber-50 text-amber-800 border border-amber-200/60",
        danger: "bg-rose-50 text-rose-700 border border-rose-200/60",
        info: "bg-sky-50 text-sky-700 border border-sky-200/60",
        purple: "bg-purple-50 text-purple-700 border border-purple-200/60",
        outline: "border border-slate-200 bg-transparent text-slate-700",
      },
      size: {
        sm: "px-2 py-0.5 text-[11px]",
        default: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-[13px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
  dotColor?: string;
  pulsing?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      className,
      variant,
      size,
      dot = false,
      dotColor,
      pulsing = false,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant, size, className }))}
        {...props}
      >
        {dot && (
          <span className="relative flex h-1.5 w-1.5 mr-1.5 shrink-0">
            {pulsing && (
              <span
                className={cn(
                  "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                  dotColor || "bg-current"
                )}
              />
            )}
            <span
              className={cn(
                "relative inline-flex rounded-full h-1.5 w-1.5",
                dotColor || "bg-current"
              )}
            />
          </span>
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";
