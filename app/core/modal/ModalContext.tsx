"use client";

import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { AlertCircle, CheckCircle2, HelpCircle, AlertTriangle, X } from "lucide-react";

export interface ConfirmOptions {
  title: string;
  message: string | React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "warning" | "primary";
}

interface ModalContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ModalContext = createContext<ModalContextValue | null>(null);

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    options: ConfirmOptions;
    resolve: ((value: boolean) => void) | null;
  }>({
    isOpen: false,
    options: { title: "", message: "" },
    resolve: null,
  });

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({
        isOpen: true,
        options,
        resolve,
      });
    });
  }, []);

  const handleClose = (result: boolean) => {
    if (confirmState.resolve) {
      confirmState.resolve(result);
    }
    setConfirmState((prev) => ({ ...prev, isOpen: false, resolve: null }));
  };

  return (
    <ModalContext.Provider value={{ confirm }}>
      {children}
      {confirmState.isOpen && (
        <ConfirmDialog
          options={confirmState.options}
          onConfirm={() => handleClose(true)}
          onCancel={() => handleClose(false)}
        />
      )}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    return {
      confirm: async () => false,
    };
  }
  return context;
}

function ConfirmDialog({
  options,
  onConfirm,
  onCancel,
}: {
  options: ConfirmOptions;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const variant = options.variant || "primary";

  const variantStyles = {
    danger: {
      btn: "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20",
      iconBg: "bg-rose-50 text-rose-600 border-rose-100",
      Icon: AlertCircle,
    },
    warning: {
      btn: "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20",
      iconBg: "bg-amber-50 text-amber-600 border-amber-100",
      Icon: AlertTriangle,
    },
    primary: {
      btn: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20",
      iconBg: "bg-indigo-50 text-indigo-600 border-indigo-100",
      Icon: HelpCircle,
    },
  }[variant];

  const IconComponent = variantStyles.Icon;

  return (
    <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-slate-950/25 backdrop-blur-[2px] animate-fade-in">
      <div
        className="w-full max-w-md bg-white rounded-3xl shadow-[0_25px_70px_-15px_rgba(15,23,42,0.18)] border border-slate-200/90 overflow-hidden transform transition-all animate-scale-up"
        role="dialog"
        aria-modal="true"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className={`p-2.5 rounded-xl border shrink-0 ${variantStyles.iconBg}`}>
              <IconComponent size={22} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-semibold text-slate-900 tracking-tight">
                {options.title}
              </h3>
              <div className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {options.message}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors"
          >
            {options.cancelLabel || "Cancel"}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-medium rounded-lg shadow-sm transition-colors ${variantStyles.btn}`}
          >
            {options.confirmLabel || "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
