"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full";

export interface UniversalModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  gridCols?: 1 | 2 | 3;
  showCloseButton?: boolean;
  closeOnEscape?: boolean;
  closeOnBackdropClick?: boolean;
  className?: string;
  bodyClassName?: string;
  isSubmitting?: boolean;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",       // ~896px - optimal for 2-column forms
  "2xl": "max-w-5xl",     // ~1024px - optimal for 3-column dense forms
  "3xl": "max-w-6xl",     // ~1152px - wide workspaces
  full: "w-[94vw] max-w-7xl",
};

/**
 * Universal Form Grid Component
 * Responsive 1, 2, or 3 columns with mobile 1-column collapse.
 */
export function UniversalModalGrid({
  cols = 2,
  gap = "gap-4 sm:gap-5",
  className = "",
  children,
}: {
  cols?: 1 | 2 | 3;
  gap?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const gridClasses = {
    1: "grid grid-cols-1",
    2: "grid grid-cols-1 md:grid-cols-2",
    3: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  };
  return <div className={`${gridClasses[cols]} ${gap} ${className}`}>{children}</div>;
}

/**
 * Universal Field Wrapper Component
 * Provides standard CRM typography, labels, required stars, and colSpan controls.
 */
export function UniversalModalField({
  label,
  required,
  caption,
  error,
  colSpan = 1,
  className = "",
  children,
}: {
  label?: React.ReactNode;
  required?: boolean;
  caption?: React.ReactNode;
  error?: React.ReactNode;
  colSpan?: 1 | 2 | 3 | "full";
  className?: string;
  children: React.ReactNode;
}) {
  const spanClasses = {
    1: "col-span-1",
    2: "col-span-1 md:col-span-2",
    3: "col-span-1 md:col-span-2 lg:col-span-3",
    full: "col-span-full",
  };

  return (
    <div className={`${spanClasses[colSpan]} flex flex-col ${className}`}>
      {label && (
        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5 flex items-center justify-between select-none">
          <span>
            {label} {required && <span className="text-rose-500 font-bold">*</span>}
          </span>
          {caption && (
            <span className="text-[10px] text-slate-400 font-normal lowercase tracking-normal">
              {caption}
            </span>
          )}
        </label>
      )}
      {children}
      {error && <p className="mt-1 text-[11px] font-semibold text-rose-600 animate-fade-in">{error}</p>}
    </div>
  );
}

/**
 * Universal Section Header for multi-section complex modals.
 */
export function UniversalModalSection({
  title,
  subtitle,
  icon,
  badge,
  className = "",
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`col-span-full pt-3 pb-2 border-b border-slate-100 flex items-center justify-between gap-2.5 ${className}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {icon && <span className="text-indigo-600 shrink-0">{icon}</span>}
        <div className="min-w-0">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 truncate">
            {title}
          </h4>
          {subtitle && <p className="text-[11px] text-slate-500 font-medium truncate">{subtitle}</p>}
        </div>
      </div>
      {badge}
    </div>
  );
}

/**
 * Universal Modal Root Component
 * Standard enterprise modal dialog: full viewport backdrop, centered card,
 * pinned header, scrollable body with 2-3 col grid, and pinned footer.
 */
export function UniversalModal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  badge,
  children,
  footer,
  size = "md",
  gridCols,
  showCloseButton = true,
  closeOnEscape = true,
  closeOnBackdropClick = true,
  className = "",
  bodyClassName = "",
  isSubmitting = false,
}: UniversalModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeOnEscape, isSubmitting, onClose]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 md:p-6 bg-slate-950/25 backdrop-blur-[2px] animate-fade-in"
      onClick={(e) => {
        if (closeOnBackdropClick && e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={modalRef}
        className={`w-full ${sizeClasses[size]} bg-white rounded-3xl shadow-[0_25px_70px_-15px_rgba(15,23,42,0.18)] border border-slate-200/90 overflow-hidden flex flex-col max-h-[88vh] my-auto animate-scale-in transition-all ${className}`}
      >
        {/* Pinned Header */}
        {(title || icon || showCloseButton) && (
          <div className="flex items-center justify-between px-6 sm:px-7 py-4.5 border-b border-slate-100 shrink-0 bg-white select-none">
            <div className="flex items-center gap-3.5 min-w-0 pr-3">
              {icon && (
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 border border-indigo-100/80 text-indigo-600 shrink-0 shadow-xs">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {typeof title === "string" ? (
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 truncate">
                      {title}
                    </h3>
                  ) : (
                    title
                  )}
                  {badge}
                </div>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-slate-500 font-medium leading-normal line-clamp-1">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Close dialog"
                className="p-2 -mr-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 rounded-xl transition-colors shrink-0 disabled:opacity-40 cursor-pointer"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        {/* Scrollable Body (min-h-0 ensures flex child respects max-h-[88vh]) */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto px-6 sm:px-7 py-6 custom-scrollbar bg-white ${
            gridCols === 2
              ? "grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
              : gridCols === 3
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
              : ""
          } ${bodyClassName}`}
        >
          {children}
        </div>

        {/* Pinned Action Footer */}
        {footer && (
          <div className="px-6 sm:px-7 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0 rounded-b-3xl">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// Compound API bindings
UniversalModal.Grid = UniversalModalGrid;
UniversalModal.Field = UniversalModalField;
UniversalModal.Section = UniversalModalSection;
