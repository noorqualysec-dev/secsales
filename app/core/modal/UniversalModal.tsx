"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Maximize2, Minimize2 } from "lucide-react";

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
  fullscreen?: boolean;
  gridCols?: 1 | 2 | 3;
  showCloseButton?: boolean;
  showMaximizeButton?: boolean;
  closeOnEscape?: boolean;
  closeOnBackdropClick?: boolean;
  className?: string;
  bodyClassName?: string;
  isSubmitting?: boolean;
}

const sizeClasses: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
  "2xl": "max-w-6xl",
  "3xl": "max-w-7xl",
  full: "w-[98vw] max-w-[1560px] h-[94vh]",
};

/**
 * Universal Form Grid Component
 * Responsive 1, 2, or 3 columns with mobile 1-column collapse.
 */
export function UniversalModalGrid({
  cols = 2,
  gap = "gap-5 sm:gap-6",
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
 * Light theme standard CRM typography, labels, required stars, and colSpan controls.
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
    <div className={`${spanClasses[colSpan]} flex flex-col space-y-1.5 ${className}`}>
      {label && (
        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center justify-between select-none">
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
      {error && <p className="text-[11px] font-semibold text-rose-600 animate-fade-in">{error}</p>}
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
      className={`col-span-full pt-4 pb-2.5 border-b border-slate-100 flex items-center justify-between gap-3 ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && <span className="text-primary shrink-0">{icon}</span>}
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
 * Full-screen ready dialog: full backdrop, light theme styling, pinned header,
 * fullscreen maximize/restore toggle, scrollable body with generous spacing, and pinned footer.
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
  size = "xl",
  fullscreen = true,
  gridCols,
  showCloseButton = true,
  showMaximizeButton = true,
  closeOnEscape = true,
  closeOnBackdropClick = true,
  className = "",
  bodyClassName = "",
  isSubmitting = false,
}: UniversalModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isMaximized, setIsMaximized] = useState(fullscreen ?? true);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keep maximized in sync if fullscreen prop changes
  useEffect(() => {
    if (fullscreen !== undefined) {
      setIsMaximized(fullscreen);
    } else {
      setIsMaximized(true);
    }
  }, [fullscreen, size]);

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

  if (!mounted || !isOpen) return null;

  const modalContent = (
    <div
      className={`fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs animate-fade-in ${
        isMaximized ? "p-0" : "p-3 sm:p-5 md:p-6"
      }`}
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
        className={`w-full bg-white border border-slate-200 shadow-2xl flex flex-col transition-all duration-200 overflow-hidden ${
          isMaximized
            ? "h-screen w-screen max-w-none max-h-none rounded-none border-none"
            : `${sizeClasses[size]} rounded-2xl max-h-[90vh] my-auto`
        } ${className}`}
      >
        {/* Pinned Header */}
        {(title || icon || showCloseButton) && (
          <div className="flex items-center justify-between px-6 sm:px-10 py-4.5 border-b border-slate-200 shrink-0 bg-white select-none">
            <div className="flex items-center gap-3.5 min-w-0 pr-3">
              {icon && (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light border border-primary/20 text-primary shrink-0 shadow-2xs">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {typeof title === "string" ? (
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 truncate">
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

            <div className="flex items-center gap-1 shrink-0">
              {showMaximizeButton && (
                <button
                  type="button"
                  onClick={() => setIsMaximized((prev) => !prev)}
                  title={isMaximized ? "Restore size" : "Expand full screen"}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  {isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
              )}

              {showCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  aria-label="Close dialog"
                  title="Close (Esc)"
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scrollable Body with generous spacing */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto ${
            isMaximized ? "px-6 sm:px-12 py-8" : "px-6 sm:px-8 py-6"
          } custom-scrollbar bg-slate-50/40 ${
            gridCols === 2
              ? "grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6"
              : gridCols === 3
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
              : ""
          } ${bodyClassName}`}
        >
          {children}
        </div>

        {/* Pinned Action Footer */}
        {footer && (
          <div
            className={`${
              isMaximized ? "px-6 sm:px-12 py-4.5" : "px-6 sm:px-8 py-4"
            } bg-white border-t border-slate-200 flex items-center justify-end gap-3 shrink-0`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

// Compound API bindings
UniversalModal.Grid = UniversalModalGrid;
UniversalModal.Field = UniversalModalField;
UniversalModal.Section = UniversalModalSection;
