import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { toast } from "@/app/core/toast/ToastContext";
import {
  getAccessToken,
  getRefreshToken,
  updateTokens,
  clearAllSessions,
  recordActivity,
  markSessionExpired,
} from "@/app/utils/session";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

export const api = axios.create({
  baseURL: configuredApiUrl ? `${configuredApiUrl}/api` : "/api",
  timeout: 20_000,
});

// ── Refresh Token Queue ───────────────────────────────────────
// When a 401 is received, the interceptor triggers a token refresh.
// While the refresh is in-flight, all subsequent 401'd requests are
// queued and replayed automatically once the new tokens arrive.

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
}

// ── Request Interceptor ──────────────────────────────────────
// Attaches the access token to every request automatically.
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Record user activity on API interactions
    if (typeof window !== "undefined") {
      recordActivity();
    }

    // Let the browser set multipart boundary automatically for FormData uploads.
    if (typeof FormData !== "undefined" && config.data instanceof FormData && config.headers) {
      config.headers.delete("Content-Type");
    }

    if (typeof window !== "undefined") {
      const accessToken = getAccessToken();
      if (accessToken && config.headers) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }

    // Attach request timestamp for debugging latency
    (config as unknown as Record<string, unknown>).__startTime = Date.now();

    if (process.env.NODE_ENV === "development") {
      console.debug(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
    }

    return config;
  },
  (error: unknown) => Promise.reject(error)
);

// ── Response Interceptor ─────────────────────────────────────
api.interceptors.response.use(
  (response) => {
    if (typeof window !== "undefined") {
      recordActivity();
    }
    if (process.env.NODE_ENV === "development") {
      const startTime = (response.config as unknown as Record<string, unknown>).__startTime as number | undefined;
      const duration = startTime ? `${Date.now() - startTime}ms` : "";
      console.debug(
        `[API Response ${response.status}] ${response.config.method?.toUpperCase()} ${response.config.url} (${duration})`
      );
    }
    return response;
  },
  async (error: AxiosError<{ message?: string; success?: boolean; code?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const url = error.config?.url;
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "An unexpected server error occurred.";

    if (process.env.NODE_ENV === "development") {
      console.error(`[API Error ${status ?? "Network"}] ${url}:`, errorMessage);
    }

    // ── Handle 401: Attempt Token Refresh ──────────────────
    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      typeof window !== "undefined" &&
      // Don't try to refresh for login or refresh-token endpoints
      !originalRequest.url?.includes("/users/login") &&
      !originalRequest.url?.includes("/users/refresh-token")
    ) {
      const refreshToken = getRefreshToken();

      // No refresh token available → force logout with expired flag
      if (!refreshToken) {
        markSessionExpired();
        window.location.href = "/login?expired=true";
        return Promise.reject(error);
      }

      // If a refresh is already in-flight, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      // Mark as refreshing and mark original request as retried
      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call the refresh endpoint with the stored refresh token
        const refreshResponse = await axios.post(
          `${api.defaults.baseURL}/users/refresh-token`,
          { refreshToken },
          { timeout: 15_000 }
        );

        const data = refreshResponse.data?.data;
        if (!data?.accessToken || !data?.refreshToken) {
          throw new Error("Invalid refresh response");
        }

        // Store the new tokens
        updateTokens(data.accessToken, data.refreshToken);

        // Update the Authorization header for the original request
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        }

        // Process all queued requests with the new token
        processQueue(null, data.accessToken);

        if (process.env.NODE_ENV === "development") {
          console.debug("[API] Token refreshed successfully, replaying failed requests");
        }

        // Replay the original request with the new token
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed → mark session expired, redirect to login
        processQueue(refreshError, null);
        markSessionExpired();

        toast.error("Session Expired", "Your session is expired, please login again");

        // Fast redirect to login with expired notice
        setTimeout(() => {
          window.location.href = "/login?expired=true";
        }, 300);

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // ── Handle other errors ────────────────────────────────
    // Automatically notify on severe unhandled server errors (500+)
    if (status && status >= 500) {
      toast.error("Server Error", errorMessage);
    }

    return Promise.reject(error);
  }
);
