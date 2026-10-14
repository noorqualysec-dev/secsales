"use client";

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration?: number;
}

interface ToastContextValue {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, "id">) => string;
  removeToast: (id: string) => void;
  clearAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// Standalone global trigger so toast can be called outside React components (e.g., in api.ts)
type ToastListener = (toast: Omit<ToastItem, "id">) => void;
let globalToastListener: ToastListener | null = null;

export const toast = {
  success: (title: string, description?: string, duration = 4000) => {
    globalToastListener?.({ type: "success", title, description, duration });
  },
  error: (title: string, description?: string, duration = 5000) => {
    globalToastListener?.({ type: "error", title, description, duration });
  },
  warning: (title: string, description?: string, duration = 4500) => {
    globalToastListener?.({ type: "warning", title, description, duration });
  },
  info: (title: string, description?: string, duration = 4000) => {
    globalToastListener?.({ type: "info", title, description, duration });
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ type, title, description, duration = 4000 }: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const newToast: ToastItem = { id, type, title, description, duration };

      setToasts((prev) => [...prev.slice(-4), newToast]); // Keep at most 5 toasts stacked

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const clearAll = useCallback(() => {
    setToasts([]);
  }, []);

  useEffect(() => {
    globalToastListener = addToast;
    return () => {
      globalToastListener = null;
    };
  }, [addToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, clearAll }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      addToast: () => "",
      removeToast: () => {},
      clearAll: () => {},
      toast,
    };
  }
  return { ...context, toast };
}

function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none select-none px-4 sm:px-0"
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const styles: Record<ToastType, { bg: string; border: string; iconColor: string; Icon: typeof CheckCircle2 }> = {
    success: {
      bg: "bg-white",
      border: "border-emerald-200 shadow-lg shadow-emerald-500/5",
      iconColor: "text-emerald-600 bg-emerald-50",
      Icon: CheckCircle2,
    },
    error: {
      bg: "bg-white",
      border: "border-rose-200 shadow-lg shadow-rose-500/5",
      iconColor: "text-rose-600 bg-rose-50",
      Icon: AlertCircle,
    },
    warning: {
      bg: "bg-white",
      border: "border-amber-200 shadow-lg shadow-amber-500/5",
      iconColor: "text-amber-600 bg-amber-50",
      Icon: AlertTriangle,
    },
    info: {
      bg: "bg-white",
      border: "border-indigo-200 shadow-lg shadow-indigo-500/5",
      iconColor: "text-indigo-600 bg-indigo-50",
      Icon: Info,
    },
  };

  const current = styles[toast.type] || styles.info;
  const IconComponent = current.Icon;

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border ${current.border} ${current.bg} transition-all duration-300 transform translate-y-0 opacity-100 shadow-xl`}
      role="alert"
    >
      <div className={`p-1.5 rounded-lg shrink-0 ${current.iconColor}`}>
        <IconComponent size={16} />
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <h4 className="text-xs font-semibold text-slate-900 leading-tight tracking-tight">
          {toast.title}
        </h4>
        {toast.description && (
          <p className="mt-1 text-[11px] text-slate-600 leading-relaxed break-words">
            {toast.description}
          </p>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="p-1 text-slate-400 hover:text-slate-600 rounded-md transition-colors"
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  );
}
