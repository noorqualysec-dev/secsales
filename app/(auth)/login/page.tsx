"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/app/services/api";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { canAccessAdminPortal } from "@/app/utils/permissions";
import {
  PRIMARY_AUTH_EVENT,
  ADMIN_AUTH_EVENT,
  PRIMARY_TOKEN_KEY,
  ADMIN_TOKEN_KEY,
  PRIMARY_USER_KEY,
  ADMIN_USER_KEY,
  getAuthenticatedHomeRoute,
  persistSession,
  clearAllSessions,
  readStoredUser,
  isSessionInactive,
  markSessionExpired,
  consumeSessionExpiredMessage,
  SESSION_EXPIRED_MESSAGE,
} from "@/app/utils/session";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    // Check if coming from an expired session redirect or pending message
    const storedMsg = consumeSessionExpiredMessage();
    let hasExpiredQuery = false;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      hasExpiredQuery = params.get("expired") === "true" || params.get("reason") === "expired";
    }

    if (storedMsg || hasExpiredQuery) {
      setSessionExpiredMessage(storedMsg || SESSION_EXPIRED_MESSAGE);
      clearAllSessions(false);
      setCheckingSession(false);
      return;
    }

    // Check if the user was inactive for > 10 minutes
    if (isSessionInactive()) {
      markSessionExpired();
      setSessionExpiredMessage(SESSION_EXPIRED_MESSAGE);
      setCheckingSession(false);
      return;
    }

    const token =
      localStorage.getItem(PRIMARY_TOKEN_KEY) ??
      localStorage.getItem(ADMIN_TOKEN_KEY);
    const user =
      readStoredUser(localStorage.getItem(PRIMARY_USER_KEY)) ??
      readStoredUser(localStorage.getItem(ADMIN_USER_KEY));

    if (token && user) {
      router.replace(getAuthenticatedHomeRoute(user.role));
      return;
    }

    clearAllSessions(false);
    const checkingTimeout = window.setTimeout(() => setCheckingSession(false), 0);
    return () => window.clearTimeout(checkingTimeout);
  }, [router]);

  const loginMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post("/users/login", { email, password });
      return response.data;
    },
    onSuccess: async (data) => {
      const responseData = data?.data;
      if (!responseData) {
        setError("The sign-in response was incomplete. Please try again.");
        return;
      }

      const {
        accessToken,
        refreshToken,
        sessionId,
        token: legacyToken,
        ...userData
      } = responseData;

      const user = userData.user || userData;
      const effectiveAccessToken = accessToken || legacyToken;

      if (!effectiveAccessToken || !user?._id) {
        setError("The sign-in response was incomplete. Please try again.");
        return;
      }

      await queryClient.cancelQueries();
      queryClient.clear();

      // Use persistSession with access and refresh tokens
      if (refreshToken) {
        persistSession(effectiveAccessToken, refreshToken, user, false);
      } else {
        // Legacy fallback (shouldn't happen with new backend, but safe)
        localStorage.setItem(PRIMARY_TOKEN_KEY, effectiveAccessToken);
        localStorage.setItem(PRIMARY_USER_KEY, JSON.stringify(user));
        if (canAccessAdminPortal(user.role)) {
          localStorage.setItem(ADMIN_TOKEN_KEY, effectiveAccessToken);
          localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
        }
      }

      window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
      window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));

      router.push("/dashboard");
    },
    onError: (error: unknown) => {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.message
        : undefined;
      setError(message || "Sign-in failed. Check your credentials and try again.");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }
    loginMutation.mutate();
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-48 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="bg-white p-6 sm:p-7 rounded-xl border border-slate-200 shadow-[0_12px_36px_rgba(15,23,42,0.07)]">
      <div className="text-center mb-6">
        <h1 className="text-xl font-semibold text-slate-900">Welcome back</h1>
        <p className="text-[13px] text-slate-500 mt-1">Sign in to your SecSales workspace</p>
      </div>

      {sessionExpiredMessage && (
        <div
          role="alert"
          className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] text-amber-800 flex items-start gap-2.5 shadow-sm"
        >
          <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-amber-900">Session Expired</p>
            <p className="mt-0.5 text-amber-800 font-medium">Your session is expired, please login again</p>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1.5">
          <label className="text-[13px] font-medium text-slate-700" htmlFor="email">
            Email Address
          </label>
          <Input 
            className="text-slate-700" 
            id="email" 
            type="email" 
            placeholder="you@company.com" 
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(""); }}
            required 
            disabled={loginMutation.isPending}
          />
        </div>
        
        <div className="space-y-1.5">
          <div>
            <label className="text-[13px] font-medium text-slate-700" htmlFor="password">
              Password
            </label>
          </div>
          <div className="relative">
            <Input 
              className="text-slate-700 pr-10" 
              id="password" 
              type={showPassword ? "text" : "password"} 
              placeholder="••••••••" 
              value={password}
              minLength={6}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              required 
              disabled={loginMutation.isPending}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              aria-label={showPassword ? "Hide password" : "Show password"}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <Button type="submit" className="w-full mt-1" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Access is provided by your SecSales administrator.
      </div>
    </div>
  );
}
