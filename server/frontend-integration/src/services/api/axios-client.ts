import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

export class ApiError extends Error {
  constructor(message: string, public status?: number, public code?: string, public data?: unknown) { super(message); }
}

// Cookies carry the login (HttpOnly, so scripts cannot read them). No tokens are ever stored in localStorage.
export const apiClient = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/v1`,
  timeout: 20000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// When an access cookie expires (every 10-15 minutes) quietly swap the refresh cookie for a new one, then retry once.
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
    const msg = err.response?.data?.message ?? (err.code === "ECONNABORTED" ? "The server took too long to answer." : "Could not reach the server.");
    throw new ApiError(msg, err.response?.status, err.response?.data?.error, err.response?.data);
  },
);
