import { apiClient } from "../api";

export interface AdminUser { id: string; email: string; name: string; role: "owner" | "manager" | "staff" }

export type LoginStep =
  | { step: "done"; admin: AdminUser }
  | { step: "mfa"; challenge: string }          // ask for the 6-digit code (or a recovery code)
  | { step: "mfa_setup"; challenge: string };   // first time: show the QR code and ask for the first code

export const adminAuthService = {
  login: (email: string, password: string) => apiClient.post<LoginStep>("/admin/auth/login", { email, password }).then((r) => r.data),
  verifyMfa: (challenge: string, input: { code?: string; recoveryCode?: string }) =>
    apiClient.post<{ step: "done"; admin: AdminUser }>("/admin/auth/mfa/verify", { challenge, ...input }).then((r) => r.data),
  mfaSetup: (challenge: string) => apiClient.post<{ secret: string; otpauthUrl: string }>("/admin/auth/mfa/setup", { challenge }).then((r) => r.data),
  mfaEnable: (challenge: string, code: string) =>
    apiClient.post<{ step: "done"; admin: AdminUser; recoveryCodes: string[] }>("/admin/auth/mfa/enable", { challenge, code }).then((r) => r.data),
  me: () => apiClient.get<AdminUser>("/admin/auth/me").then((r) => r.data),
  logout: () => apiClient.post("/admin/auth/logout").then(() => undefined),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post("/admin/auth/change-password", { currentPassword, newPassword }).then(() => undefined),
};