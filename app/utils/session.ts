import type { User } from "@/app/types";

// ── Storage Keys ──────────────────────────────────────────────
export const PRIMARY_TOKEN_KEY = "token";
export const PRIMARY_USER_KEY = "user";
export const REFRESH_TOKEN_KEY = "refresh_token";
export const LAST_ACTIVITY_KEY = "last_activity_timestamp";
export const SESSION_EXPIRED_KEY = "session_expired_message";

// ── Inactivity & Expiry Settings ──────────────────────────────
// Inactivity timeout: 10 minutes (in milliseconds)
export const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
export const SESSION_EXPIRED_MESSAGE = "Your session is expired, please login again";

// Legacy keys (kept for backward compat during migration)
export const ADMIN_TOKEN_KEY = "admin_token";
export const ADMIN_USER_KEY = "admin_user";

// ── Auth Events ───────────────────────────────────────────────
export const PRIMARY_AUTH_EVENT = "auth-change";
export const ADMIN_AUTH_EVENT = "admin-auth-change";

// ── Inactivity Helpers ────────────────────────────────────────

let lastThrottledActivity = 0;

/**
 * Records user activity timestamp in localStorage.
 * Throttled to prevent flooding storage writes during rapid events (e.g. mousemove).
 */
export function recordActivity(throttleMs: number = 2000): void {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (throttleMs > 0 && now - lastThrottledActivity < throttleMs) {
    return;
  }
  lastThrottledActivity = now;
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, now.toString());
  } catch {}
}

/**
 * Returns the timestamp of the user's last recorded interaction, or null if unset.
 */
export function getLastActivity(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
    if (!raw) return null;
    const parsed = parseInt(raw, 10);
    return isNaN(parsed) ? null : parsed;
  } catch {
    return null;
  }
}

/**
 * Checks whether the current user session is inactive (> 10 minutes since last interaction).
 * Returns true if an active session exists AND more than timeoutMs has elapsed since lastActivity.
 */
export function isSessionInactive(timeoutMs: number = INACTIVITY_TIMEOUT_MS): boolean {
  if (typeof window === "undefined") return false;
  const token =
    localStorage.getItem(PRIMARY_TOKEN_KEY) ??
    localStorage.getItem(ADMIN_TOKEN_KEY);
  if (!token) return false;

  const lastActivity = getLastActivity();
  // If user has a token but no last activity recorded yet, record current time and allow
  if (!lastActivity) {
    recordActivity(0);
    return false;
  }

  return Date.now() - lastActivity > timeoutMs;
}

/**
 * Flags the session as expired so the login screen can display the warning message.
 * Clears all stored auth tokens and user data.
 */
export function markSessionExpired(message: string = SESSION_EXPIRED_MESSAGE): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_EXPIRED_KEY, message);
  } catch {}
  clearAllSessions();
}

/**
 * Retrieves and clears any pending session-expired message from sessionStorage.
 */
export function consumeSessionExpiredMessage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const msg = sessionStorage.getItem(SESSION_EXPIRED_KEY);
    if (msg) {
      sessionStorage.removeItem(SESSION_EXPIRED_KEY);
      return msg;
    }
  } catch {}
  return null;
}

// ── Route Helpers ─────────────────────────────────────────────
export function getAuthenticatedHomeRoute(_role?: User["role"]): string {
  return "/dashboard";
}

// ── User Parsing ──────────────────────────────────────────────
export function readStoredUser(raw: string | null): User | null {
  if (!raw) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      return null;
    }

    const user = value as Record<string, unknown>;
    if (
      typeof user._id !== "string" ||
      !user._id.trim() ||
      typeof user.name !== "string" ||
      typeof user.email !== "string" ||
      (user.role !== "admin" && user.role !== "manager" && user.role !== "sales_rep")
    ) {
      return null;
    }

    return value as User;
  } catch {
    return null;
  }
}

// ── Token Accessors ───────────────────────────────────────────
export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(PRIMARY_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

// ── Session Persistence ───────────────────────────────────────

/**
 * Stores the session (access token, refresh token, user data).
 * Called after login and after a successful token refresh.
 */
export function persistSession(
  accessToken: string,
  refreshToken: string,
  user: User,
  dispatchEvent = true
) {
  localStorage.setItem(PRIMARY_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  localStorage.setItem(PRIMARY_USER_KEY, JSON.stringify(user));

  // Legacy compat: keep admin_token in sync for existing components
  if (user.role === "admin") {
    localStorage.setItem(ADMIN_TOKEN_KEY, accessToken);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
  }

  // Record initial activity timestamp on login / refresh
  recordActivity(0);

  // Clear any stale expired message
  try {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
  } catch {}

  // Clean up any old session_id left in storage
  localStorage.removeItem("session_id");

  if (dispatchEvent) {
    window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
  }
}

/**
 * Updates just the tokens after a refresh (doesn't change user data).
 */
export function updateTokens(
  accessToken: string,
  refreshToken: string,
) {
  localStorage.setItem(PRIMARY_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);

  // Also update admin_token if it exists
  if (localStorage.getItem(ADMIN_TOKEN_KEY)) {
    localStorage.setItem(ADMIN_TOKEN_KEY, accessToken);
  }

  // Clean up any old session_id left in storage
  localStorage.removeItem("session_id");

  recordActivity(0);
}

/**
 * Clears all session data. Called on logout or auth failure.
 */
export function clearAllSessions(dispatchEvent = true) {
  localStorage.removeItem(PRIMARY_TOKEN_KEY);
  localStorage.removeItem(PRIMARY_USER_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem("session_id");
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
  localStorage.removeItem(LAST_ACTIVITY_KEY);

  if (dispatchEvent) {
    window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
  }
}

// ── Legacy Compat Functions ───────────────────────────────────
// These are still used by existing components and will delegate to the new API.

export function persistPrimarySession(
  token: string,
  user: User,
  dispatchEvent = true
) {
  localStorage.setItem(PRIMARY_TOKEN_KEY, token);
  localStorage.setItem(PRIMARY_USER_KEY, JSON.stringify(user));

  if (dispatchEvent) {
    window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
  }
}

export function clearPrimarySession(dispatchEvent = true) {
  localStorage.removeItem(PRIMARY_TOKEN_KEY);
  localStorage.removeItem(PRIMARY_USER_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem("session_id");

  if (dispatchEvent) {
    window.dispatchEvent(new Event(PRIMARY_AUTH_EVENT));
  }
}

export function persistAdminSession(
  token: string,
  user: User,
  dispatchEvent = true
) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));

  if (dispatchEvent) {
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
  }
}

export function clearAdminSession(dispatchEvent = true) {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);

  if (dispatchEvent) {
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
  }
}
