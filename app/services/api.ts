import axios, { InternalAxiosRequestConfig } from "axios";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");

export const api = axios.create({
  baseURL: configuredApiUrl ? `${configuredApiUrl}/api` : "/api",
  timeout: 20_000,
});

// Interceptor to automatically attach the user's JWT Token to all API requests
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Let the browser set multipart boundary automatically for FormData uploads.
    if (typeof FormData !== "undefined" && config.data instanceof FormData && config.headers) {
      config.headers.delete("Content-Type");
    }

    if (typeof window !== "undefined") {
      let tokenValue = null;

      // Smart decision: If the page URL starts with /admin, look for the admin_token first
      if (window.location.pathname.startsWith("/admin")) {
        tokenValue = localStorage.getItem("admin_token");
      }

      // If no admin token or NOT an admin path, use the standard token, then fallback to admin_token
      if (!tokenValue) {
        tokenValue = localStorage.getItem("token");
      }
      if (!tokenValue) {
        tokenValue = localStorage.getItem("admin_token");
      }

      if (tokenValue && config.headers) {
        config.headers.Authorization = `Bearer ${tokenValue}`;
      }
    }
    return config;
  },
  (error: unknown) => Promise.reject(error)
);
