"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  User as UserIcon,
  Shield,
  KeyRound,
  Mail,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  Save,
  ShieldCheck,
  Check,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { useProfile, useUpdateProfile, useChangePassword } from "@/app/hooks/useProfile";
import type { User } from "@/app/types";

interface ProfileSectionProps {
  initialUser?: User | null;
  workspaceType?: "sales" | "admin";
}

export function ProfileSection({ workspaceType = "sales" }: ProfileSectionProps) {
  const { data: profile, isLoading, isError, error, refetch } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();

  // Name editing state
  const [name, setName] = useState("");
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  // Password fields state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState<string | null>(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState<string | null>(null);

  // Sync profile data into name state
  useEffect(() => {
    if (profile?.name) {
      setName(profile.name);
    }
  }, [profile?.name]);

  // Real-time password requirement validations
  const hasCurrentPasswordMinLength = currentPassword.length >= 6;
  const hasMinLength = newPassword.length >= 6;
  const hasConfirmPasswordMinLength = confirmPassword.length >= 6;
  const hasLetter = /[A-Za-z]/.test(newPassword);
  const hasNumberOrSymbol = /[\d!@#$%^&*()_+\-=[\]{}|;:,.<>?/~`'"]/.test(newPassword);
  const allowedCharsValid = /^[A-Za-z0-9!@#$%^&*()_+\-=[\]{}|;:,.<>?/~`'"\\ ]*$/.test(newPassword);
  const passwordsMatch = hasMinLength && newPassword === confirmPassword;

  const isPasswordFormValid =
    hasCurrentPasswordMinLength &&
    hasMinLength &&
    hasConfirmPasswordMinLength &&
    allowedCharsValid &&
    passwordsMatch &&
    currentPassword !== newPassword;

  const initials = useMemo(() => {
    const raw = (profile?.name || name || "User").trim();
    return raw
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, [profile?.name, name]);

  const formattedDate = useMemo(() => {
    if (!profile?.createdAt) return "Active member";
    try {
      const date = new Date(profile.createdAt);
      if (isNaN(date.getTime())) return "Active member";
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "Active member";
    }
  }, [profile?.createdAt]);

  const roleLabel = useMemo(() => {
    switch (profile?.role?.toLowerCase()) {
      case "admin":
        return "Administrator";
      case "manager":
        return "Sales Manager";
      case "sales-rep":
      case "sales_rep":
        return "Sales Representative";
      default:
        return profile?.role || "Team Member";
    }
  }, [profile?.role]);

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccessMsg(null);
    setProfileErrorMsg(null);

    const trimmed = name.trim();
    if (!trimmed) {
      setProfileErrorMsg("Name cannot be empty");
      return;
    }
    if (trimmed.length < 2) {
      setProfileErrorMsg("Name must be at least 2 characters long");
      return;
    }
    if (trimmed === profile?.name) {
      setProfileSuccessMsg("Profile is already up to date");
      return;
    }

    try {
      const res = await updateProfileMutation.mutateAsync({ name: trimmed });
      setProfileSuccessMsg(res?.message || "Profile name updated successfully");
      setTimeout(() => setProfileSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : err instanceof Error
        ? err.message
        : "Failed to update profile";
      setProfileErrorMsg(msg);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccessMsg(null);
    setPasswordErrorMsg(null);

    if (!currentPassword) {
      setPasswordErrorMsg("Current password is required");
      return;
    }
    if (currentPassword.length < 6) {
      setPasswordErrorMsg("Current password must be at least 6 characters long");
      return;
    }
    if (!newPassword) {
      setPasswordErrorMsg("New password is required");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordErrorMsg("New password must be at least 6 characters long");
      return;
    }
    if (!confirmPassword) {
      setPasswordErrorMsg("Confirm password is required");
      return;
    }
    if (confirmPassword.length < 6) {
      setPasswordErrorMsg("Confirm password must be at least 6 characters long");
      return;
    }
    const allowedCharsRegex = /^[A-Za-z0-9!@#$%^&*()_+\-=[\]{}|;:,.<>?/~`'"\\ ]+$/;
    if (!allowedCharsRegex.test(newPassword)) {
      setPasswordErrorMsg("New password contains invalid characters. Letters, numbers, and special characters are allowed");
      return;
    }
    if (!passwordsMatch) {
      setPasswordErrorMsg("New password and confirm password do not match");
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordErrorMsg("New password cannot be identical to your current password");
      return;
    }

    try {
      const res = await changePasswordMutation.mutateAsync({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setPasswordSuccessMsg(res?.message || "Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccessMsg(null), 5000);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : err instanceof Error
        ? err.message
        : "Failed to change password";
      setPasswordErrorMsg(msg);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-20 bg-slate-100 rounded-xl border border-slate-200" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-72 bg-slate-100 rounded-xl border border-slate-200" />
          <div className="h-72 bg-slate-100 rounded-xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 bg-white border border-slate-200 rounded-xl text-center shadow-sm">
        <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-lg flex items-center justify-center mx-auto mb-3">
          <AlertCircle size={20} />
        </div>
        <h2 className="text-sm font-semibold text-slate-900 mb-1">Failed to load profile</h2>
        <p className="text-xs text-slate-500 mb-4">{error?.message || "An error occurred while loading your profile."}</p>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-hover shadow-sm shadow-primary/20 text-white rounded-lg text-xs font-medium transition"
        >
          <RefreshCw size={13} /> Try again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-8 animate-fade-in-up">
      {/* ── Header Banner (Clean, Minimal, Professional) ───────────── */}
      <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <UserCheck size={13} /> Account settings
          </p>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            My Profile
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your personal profile details and security credentials
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary-light border border-primary/20 flex items-center justify-center text-primary font-semibold text-xs shrink-0">
            {initials}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-slate-900 truncate">
              {profile?.name || "User"}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-primary-light text-primary border border-primary/20">
                {roleLabel}
              </span>
              {profile?.isActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Active
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Content Grid ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* ── Left Card: Profile Details ─────────────────────────────── */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
              <div className="w-7 h-7 rounded-lg bg-primary-light border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <UserIcon size={14} />
              </div>
              <div>
                <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  Personal Details
                </h2>
                <p className="text-[11px] text-slate-400">Basic account information</p>
              </div>
            </div>

            {profileSuccessMsg && (
              <div
                role="alert"
                className="mb-3.5 flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs"
              >
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            {profileErrorMsg && (
              <div
                role="alert"
                className="mb-3.5 flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs"
              >
                <AlertCircle size={14} className="text-rose-600 shrink-0" />
                <span>{profileErrorMsg}</span>
              </div>
            )}

            <form id="profile-name-form" onSubmit={handleUpdateName} className="space-y-3.5">
              {/* Display Name */}
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (profileErrorMsg) setProfileErrorMsg(null);
                  }}
                  required
                  maxLength={60}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition"
                  placeholder="Enter full name"
                />
              </div>

              {/* Email Address (Read-only) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="profile-email" className="block text-xs font-medium text-slate-700">
                    Email Address
                  </label>
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Lock size={10} /> Admin managed
                  </span>
                </div>
                <input
                  id="profile-email"
                  type="email"
                  value={profile?.email || ""}
                  disabled
                  readOnly
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 cursor-not-allowed select-all"
                />
              </div>

              {/* Account Metadata Grid */}
              <div className="pt-2 grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50">
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block mb-0.5">
                    Assigned Role
                  </span>
                  <span className="font-medium text-slate-800 text-[11px] truncate block">
                    {roleLabel}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50">
                  <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block mb-0.5">
                    Member Since
                  </span>
                  <span className="font-medium text-slate-800 text-[11px] block">
                    {formattedDate}
                  </span>
                </div>
              </div>
            </form>
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4 flex justify-end">
            <button
              type="submit"
              form="profile-name-form"
              disabled={updateProfileMutation.isPending || name.trim() === profile?.name}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover shadow-sm shadow-primary/20 disabled:opacity-50 text-white text-xs font-medium transition"
            >
              {updateProfileMutation.isPending ? (
                <>
                  <RefreshCw size={12} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={12} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Right Card: Password Management ───────────────────────── */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
              <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
                <KeyRound size={14} />
              </div>
              <div>
                <h2 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                  Security & Password
                </h2>
                <p className="text-[11px] text-slate-400">Update login credentials</p>
              </div>
            </div>

            {passwordSuccessMsg && (
              <div
                role="alert"
                className="mb-3.5 flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs"
              >
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>{passwordSuccessMsg}</span>
              </div>
            )}

            {passwordErrorMsg && (
              <div
                role="alert"
                className="mb-3.5 flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs"
              >
                <AlertCircle size={14} className="text-rose-600 shrink-0" />
                <span>{passwordErrorMsg}</span>
              </div>
            )}

            <form id="change-password-form" onSubmit={handleChangePassword} className="space-y-3">
              {/* Current Password */}
              <div>
                <label htmlFor="current-password" className="block text-xs font-medium text-slate-700 mb-1">
                  Current Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="current-password"
                    type={showCurrentPassword ? "text" : "password"}
                    value={currentPassword}
                    minLength={6}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (passwordErrorMsg) setPasswordErrorMsg(null);
                    }}
                    required
                    autoComplete="current-password"
                    placeholder="Enter current password"
                    className="w-full rounded-lg border border-slate-200 bg-white pl-3 pr-8 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                    aria-label={showCurrentPassword ? "Hide password" : "Show password"}
                  >
                    {showCurrentPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label htmlFor="new-password" className="block text-xs font-medium text-slate-700 mb-1">
                  New Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    minLength={6}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordErrorMsg) setPasswordErrorMsg(null);
                    }}
                    required
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    className="w-full rounded-lg border border-slate-200 bg-white pl-3 pr-8 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
                <label htmlFor="confirm-password" className="block text-xs font-medium text-slate-700 mb-1">
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    minLength={6}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordErrorMsg) setPasswordErrorMsg(null);
                    }}
                    required
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    className="w-full rounded-lg border border-slate-200 bg-white pl-3 pr-8 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </div>
              </div>

              {/* Minimal Requirements Checklist */}
              <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 space-y-1">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block tracking-wider">
                  Password Rules
                </span>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                  <span className={`flex items-center gap-1 ${hasMinLength ? "text-emerald-700 font-medium" : "text-slate-400"}`}>
                    <Check size={11} className={hasMinLength ? "text-emerald-600" : "text-slate-300"} />
                    6+ characters
                  </span>
                  <span className={`flex items-center gap-1 ${hasLetter ? "text-emerald-700 font-medium" : "text-slate-400"}`}>
                    <Check size={11} className={hasLetter ? "text-emerald-600" : "text-slate-300"} />
                    Letters (A-Z, a-z)
                  </span>
                  <span className={`flex items-center gap-1 ${hasNumberOrSymbol ? "text-emerald-700 font-medium" : "text-slate-400"}`}>
                    <Check size={11} className={hasNumberOrSymbol ? "text-emerald-600" : "text-slate-300"} />
                    Numbers & symbols
                  </span>
                  <span className={`flex items-center gap-1 ${passwordsMatch ? "text-emerald-700 font-medium" : "text-slate-400"}`}>
                    <Check size={11} className={passwordsMatch ? "text-emerald-600" : "text-slate-300"} />
                    Match confirm
                  </span>
                </div>
              </div>
            </form>
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4 flex justify-end">
            <button
              type="submit"
              form="change-password-form"
              disabled={changePasswordMutation.isPending || !isPasswordFormValid}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium transition"
            >
              {changePasswordMutation.isPending ? (
                <>
                  <RefreshCw size={12} className="animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <KeyRound size={12} />
                  Update Password
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
