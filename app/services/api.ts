import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { toast } from "@/app/core/toast/ToastContext";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

export const api = axios.create({
  baseURL: configuredApiUrl ? `${configuredApiUrl}/api` : "/api",
  timeout: 20_000,
});

// Request interceptor: Attach unified JWT Token & track start time for debugging
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Let the browser set multipart boundary automatically for FormData uploads.
    if (typeof FormData !== "undefined" && config.data instanceof FormData && config.headers) {
      config.headers.delete("Content-Type");
    }

    if (typeof window !== "undefined") {
      // Unified token resolution: checks primary token first, then admin_token
      const tokenValue =
        localStorage.getItem("token") ||
        localStorage.getItem("admin_token");

      if (tokenValue && config.headers) {
        config.headers.Authorization = `Bearer ${tokenValue}`;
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

// Response interceptor: Measure latency, provide unified error extraction and debug logs
api.interceptors.response.use(
  (response) => {
    if (process.env.NODE_ENV === "development") {
      const startTime = (response.config as unknown as Record<string, unknown>).__startTime as number | undefined;
      const duration = startTime ? `${Date.now() - startTime}ms` : "";
      console.debug(
        `[API Response ${response.status}] ${response.config.method?.toUpperCase()} ${response.config.url} (${duration})`
      );
    }
    return response;
  },
  (error: AxiosError<{ message?: string; success?: boolean }>) => {
    const status = error.response?.status;
    const url = error.config?.url;
    const errorMessage =
      error.response?.data?.message ||
      error.message ||
      "An unexpected server error occurred.";

    if (process.env.NODE_ENV === "development") {
      console.error(`[API Error ${status ?? "Network"}] ${url}:`, errorMessage);
    }

    // Automatically notify on severe unhandled server errors (500+)
    if (status && status >= 500) {
      toast.error("Server Error", errorMessage);
    }

    return Promise.reject(error);
  }
);
