import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

/** Error with the server's friendly message plus its status code (401, 429, ...). */
export class ApiError extends Error {
  constructor(message: string, public status?: number, public code?: string) { super(message); }
}

// Login lives in HttpOnly cookies set by the backend (scripts cannot read them).
// No tokens are ever stored in localStorage.
export const apiClient = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/v1`,
  // On the server (page rendering) give up after 6 seconds so a slow backend never freezes a page.
  timeout: typeof window === "undefined" ? 6000 : 20000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// Access cookies last 10-15 minutes. When one expires, quietly swap the refresh cookie for a new one and retry once.
let refreshing: Promise<void> | null = null;
const refreshFor = (admin: boolean) =>
  (refreshing ??= apiClient.post(admin ? "/admin/auth/refresh" : "/auth/refresh").then(() => undefined).finally(() => { refreshing = null; }));

apiClient.interceptors.response.use(
  (res) => res,
  async (err: AxiosError<{ message?: string; error?: string }>) => {
    const cfg = err.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
    const url = cfg?.url ?? "";
    const isAuthCall = /\/auth\/(login|refresh|otp|mfa|logout)/.test(url);
    if (err.response?.status === 401 && cfg && !cfg._retried && !isAuthCall) {
      cfg._retried = true;
      try { await refreshFor(url.startsWith("/admin")); return apiClient(cfg); } catch { /* fall through to the original error */ }
    }
    const message = err.response?.data?.message ?? (err.code === "ECONNABORTED" ? "The server took too long to answer." : "Could not reach the server.");
    throw new ApiError(message, err.response?.status, err.response?.data?.error);
  },
);