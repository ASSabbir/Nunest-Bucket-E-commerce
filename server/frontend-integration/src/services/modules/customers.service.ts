import { dataAdapter } from "../adapters";
import { apiClient } from "../api";
import type { Customer, OrderAddress } from "@/types";

/**
 * Customers sign in with a one-time code sent by SMS (no passwords to steal).
 *   1) requestOtp(phone)            -> SMS arrives
 *   2) verifyOtp(phone, code, name) -> signed in (account is created the first time)
 */
export const customersService = {
  list: () => dataAdapter.customers.list(), // admin panel

  requestOtp: (phone: string) => apiClient.post<{ sent: boolean; resendAfterSec: number }>("/auth/otp/request", { phone }).then((r) => r.data),
  verifyOtp: (phone: string, code: string, name?: string) => apiClient.post<Customer>("/auth/otp/verify", { phone, code, name }).then((r) => r.data),
  me: () => apiClient.get<Customer>("/me").then((r) => r.data),
  updateProfile: (patch: { name?: string; email?: string | null }) => apiClient.patch<Customer>("/me", patch).then((r) => r.data),
  addAddress: (_customerId: string, address: OrderAddress) => apiClient.post<Customer>("/me/addresses", address).then(() => undefined),
  logout: () => apiClient.post("/auth/logout").then(() => undefined),
};
