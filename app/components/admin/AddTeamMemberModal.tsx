"use client";

import { useState, useEffect } from "react";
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
  AlertCircle,
  Sparkles,
  Check,
} from "lucide-react";
import {
  UniversalModal,
  UniversalModalGrid,
  UniversalModalField,
} from "@/app/core/modal/UniversalModal";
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
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserType["role"]>("sales_rep");
  const [showPassword, setShowPassword] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setName("");
      setEmail("");
      setPassword("");
      setRole("sales_rep");
      setShowPassword(false);
      if (onClearError) onClearError();
    }
  }, [isOpen, onClearError]);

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

  const inputClass =
    "w-full bg-slate-50/70 border border-slate-200/90 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all outline-none";

  return (
    <UniversalModal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      isSubmitting={isPending}
      icon={<UserPlus size={18} />}
      title="Add Team Member"
      subtitle="Provision access credentials and assign workspace permissions."
      footer={
        <>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer shadow-2xs"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-team-member-form"
            disabled={isPending || !name.trim() || !email.trim() || password.length < 6}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 shadow-md shadow-indigo-600/20 hover:shadow-lg hover:shadow-indigo-600/30 cursor-pointer"
          >
            {isPending ? "Creating Account..." : "Create Account"}
          </button>
        </>
      }
    >
      <form id="add-team-member-form" onSubmit={handleSubmit} className="space-y-4">
        {/* 2-Column Responsive Grid for Core Information */}
        <UniversalModalGrid cols={2} gap="gap-4 sm:gap-5">
          {/* Full Name */}
          <UniversalModalField label="Full Name" required colSpan={1}>
            <div className="relative">
              <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                required
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (onClearError) onClearError();
                }}
                placeholder="e.g. Alex Morgan"
                className={`${inputClass} pl-9.5`}
              />
            </div>
          </UniversalModalField>

          {/* Email Address */}
          <UniversalModalField label="Work Email Address" required colSpan={1}>
            <div className="relative">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (onClearError) onClearError();
                }}
                placeholder="alex.morgan@company.com"
                className={`${inputClass} pl-9.5`}
              />
            </div>
          </UniversalModalField>

          {/* Temporary Password */}
          <UniversalModalField
            label="Temporary Password"
            required
            caption="Min 6 characters · Share securely"
            colSpan="full"
          >
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Key size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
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
                  className={`${inputClass} pl-9.5 pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <button
                type="button"
                onClick={handleGeneratePassword}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-colors shrink-0 shadow-2xs cursor-pointer"
              >
                <Sparkles size={13} />
                Generate
              </button>
            </div>
          </UniversalModalField>

          {/* 3-Column Role Selection Cards */}
          <div className="col-span-full">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block select-none">
              Portal Role &amp; Access Level <span className="text-rose-500 font-bold">*</span>
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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
                    className={`relative flex flex-col text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/60 shadow-xs ring-2 ring-indigo-500/25"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 hover:-translate-y-0.5 shadow-2xs"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                          isSelected
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Icon size={15} />
                      </div>
                      {isSelected ? (
                        <div className="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                          <Check size={10} strokeWidth={3} />
                        </div>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          {r.badge}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs font-bold ${
                        isSelected ? "text-indigo-950" : "text-slate-900"
                      }`}
                    >
                      {r.title}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug mt-1 line-clamp-2">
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
              className="col-span-full flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-700 animate-fade-in"
            >
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}
        </UniversalModalGrid>
      </form>
    </UniversalModal>
  );
}
