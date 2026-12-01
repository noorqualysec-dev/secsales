"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/app/utils/cn";

export const buttonVariants = cva(
  "inline-flex flex-row items-center justify-center gap-2 whitespace-nowrap rounded-xl text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] select-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-white hover:bg-primary-hover shadow-2xs hover:shadow-xs focus-visible:ring-primary ring-offset-white",
        primary:
          "bg-primary text-white hover:bg-primary-hover shadow-2xs hover:shadow-xs focus-visible:ring-primary ring-offset-white",
        secondary:
          "bg-slate-100 text-slate-800 hover:bg-slate-200/80 hover:text-slate-900 focus-visible:ring-slate-400 ring-offset-white",
        outline:
          "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 shadow-2xs focus-visible:ring-primary ring-offset-white",
        ghost:
          "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 focus-visible:ring-slate-400 ring-offset-white",
        danger:
          "bg-rose-600 text-white hover:bg-rose-700 shadow-2xs hover:shadow-xs focus-visible:ring-rose-500 ring-offset-white",
        success:
          "bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs hover:shadow-xs focus-visible:ring-emerald-500 ring-offset-white",
        link:
          "text-primary underline-offset-4 hover:underline focus-visible:ring-primary p-0 h-auto font-normal",
      },
      size: {
        default: "h-9 px-4 py-2 text-xs",
        xs: "h-7 px-2.5 text-[11px] rounded-lg",
        sm: "h-8.5 px-3.5 py-1.5 text-xs rounded-lg",
        lg: "h-10 px-5 text-sm rounded-xl",
        icon: "h-9 w-9 p-0 rounded-xl",
        "icon-sm": "h-7.5 w-7.5 p-0 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      loading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
        {!loading && leftIcon && (
          <span className="shrink-0 inline-flex items-center justify-center">{leftIcon}</span>
        )}
        <span className="inline-flex flex-row items-center justify-center gap-1.5 whitespace-nowrap shrink-0">
          {children}
        </span>
        {!loading && rightIcon && (
          <span className="shrink-0 inline-flex items-center justify-center">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
