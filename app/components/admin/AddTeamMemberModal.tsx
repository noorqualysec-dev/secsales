"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  UserPlus,
  User,
  Mail,
  Key,
  Eye,
  EyeOff,
  ShieldCheck,
  Briefcase,
  Shield,
  X,
  AlertCircle,
  Sparkles,
  Check,
} from "lucide-react";
import type { User as UserType } from "@/app/types";

interface AddTeamMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProvision: (data: {
    name: string;
    email: string;
    password: string;
    role: UserType["role"];
  }) => Promise<void>;
  isPending: boolean;
  errorMessage?: string;
  onClearError?: () => void;
}

const ROLES: Array<{
  id: UserType["role"];
  title: string;
  badge: string;
  description: string;
  icon: typeof Briefcase;
}> = [
  {
    id: "sales_rep",
    title: "Sales Rep",
    badge: "Core",
    description: "Manage individual leads, proposals, activities, and customer communication.",
    icon: Briefcase,
  },
  {
    id: "manager",
    title: "Lead Manager",
    badge: "Team",
    description: "Team performance tracking, pipeline audit, lead assignment, and sales tools.",
    icon: ShieldCheck,
  },
  {
    id: "admin",
    title: "Administrator",
    badge: "Full Access",
    description: "Full portal control, system-wide settings, and user provisioning.",
    icon: Shield,
  },
];

function generateSecurePassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$%&*";
  let pwd = "";
  for (let i = 0; i < 10; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

export function AddTeamMemberModal({
  isOpen,
  onClose,
  onProvision,
  isPending,
  errorMessage,
  onClearError,
}: AddTeamMemberModalProps) {
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserType["role"]>("sales_rep");
  const [showPassword, setShowPassword] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling when modal is open
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isPending, onClose]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setName("");
      setEmail("");
      setPassword("");
      setRole("sales_rep");
      setShowPassword(false);
      setCopiedNotification(false);
      if (onClearError) onClearError();
    }
  }, [isOpen, onClearError]);

  if (!isOpen || !mounted) return null;

  const handleGeneratePassword = () => {
    const generated = generateSecurePassword();
    setPassword(generated);
    setShowPassword(true);
    if (onClearError) onClearError();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onProvision({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
    });
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 sm:p-6 backdrop-blur-[2px] animate-fade-in overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isPending) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-team-member-modal-title"
        className="relative w-full max-w-xl max-h-[90vh] my-auto flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden animate-fade-in-up"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6 shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 shrink-0">
              <UserPlus size={18} />
            </div>
            <div>
              <h2 id="add-team-member-modal-title" className="text-base font-semibold text-slate-900 tracking-tight">
                Add Team Member
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Provision access credentials and assign workspace permissions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1 overflow-hidden">
          <div className="overflow-y-auto p-5 sm:p-6 space-y-4 custom-scrollbar flex-1 min-h-0">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (onClearError) onClearError();
                  }}
                  placeholder="e.g. Alex Morgan"
                  className="h-9.5 w-full rounded-lg border border-slate-300 bg-white pl-9.5 pr-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Work email address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (onClearError) onClearError();
                  }}
                  placeholder="alex.morgan@company.com"
                  className="h-9.5 w-full rounded-lg border border-slate-300 bg-white pl-9.5 pr-3 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {/* Temporary Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Temporary password <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
                >
                  <Sparkles size={12} /> Generate password
                </button>
              </div>
              <div className="relative">
                <Key size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (onClearError) onClearError();
                  }}
                  placeholder="Minimum 6 characters"
                  className="h-9.5 w-full rounded-lg border border-slate-300 bg-white pl-9.5 pr-10 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Share this password securely with the user upon onboarding.
              </p>
            </div>

            {/* Role Selection */}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Portal Role & Access Level <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {ROLES.map((r) => {
                  const isSelected = role === r.id;
                  const Icon = r.icon;

                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRole(r.id);
                        if (onClearError) onClearError();
                      }}
                      className={`relative flex flex-col text-left p-3 rounded-xl border transition-all ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-500/20"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          <Icon size={14} />
                        </div>
                        {isSelected && (
                          <div className="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check size={10} strokeWidth={3} />
                          </div>
                        )}
                      </div>
                      <p className={`text-xs font-semibold ${isSelected ? "text-indigo-950" : "text-slate-900"}`}>
                        {r.title}
                      </p>
                      <p className="text-[10px] text-slate-500 leading-tight mt-1 line-clamp-2">
                        {r.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 animate-fade-in"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
                <span className="leading-snug">{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-200 px-5 py-3.5 sm:px-6 flex items-center justify-end gap-2.5 bg-slate-50/80 shrink-0">
            <button
              type="button"
              disabled={isPending}
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || !name.trim() || !email.trim() || password.length < 6}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50 shadow-2xs"
            >
              {isPending ? "Creating Account..." : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
