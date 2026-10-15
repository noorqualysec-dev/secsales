"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/app/utils/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] select-none",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-white hover:bg-primary-hover shadow-xs hover:shadow-sm focus-visible:ring-primary ring-offset-white",
        primary:
          "bg-primary text-white hover:bg-primary-hover shadow-xs hover:shadow-sm focus-visible:ring-primary ring-offset-white",
        secondary:
          "bg-slate-100 text-slate-800 hover:bg-slate-200/80 hover:text-slate-900 focus-visible:ring-slate-400 ring-offset-white",
        outline:
          "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 shadow-2xs focus-visible:ring-primary ring-offset-white",
        ghost:
          "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 focus-visible:ring-slate-400 ring-offset-white",
        danger:
          "bg-danger text-white hover:opacity-90 shadow-xs hover:shadow-sm focus-visible:ring-danger ring-offset-white",
        success:
          "bg-success text-white hover:opacity-90 shadow-xs hover:shadow-sm focus-visible:ring-success ring-offset-white",
        link:
          "text-primary underline-offset-4 hover:underline focus-visible:ring-primary p-0 h-auto font-normal",
      },
      size: {
        default: "h-9 px-3.5 py-2",
        xs: "h-7 px-2 text-xs rounded-md",
        sm: "h-8 px-2.5 text-xs rounded-md",
        lg: "h-10 px-5 text-sm rounded-lg",
        icon: "h-9 w-9 p-0",
        "icon-sm": "h-7 w-7 p-0 rounded-md",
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
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5 shrink-0" />
        ) : leftIcon ? (
          <span className="mr-1.5 shrink-0 inline-flex items-center">{leftIcon}</span>
        ) : null}
        <span>{children}</span>
        {!loading && rightIcon ? (
          <span className="ml-1.5 shrink-0 inline-flex items-center">{rightIcon}</span>
        ) : null}
      </button>
    );
  }
);

Button.displayName = "Button";
