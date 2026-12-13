import { dataAdapter } from "../adapters";
import { apiClient, ApiError } from "../api";
import type { Customer, OrderAddress } from "@/types";

/**
 * Customers sign in with email + password (no SMS code needed).
 *   register({ name, email, phone, password }) -> account created and signed in
 *   login(email, password)                      -> signed in
 * (The SMS-code functions below still exist for later use but are not used by the sign-in screen.)
 */
export const customersService = {
  list: () => dataAdapter.customers.list(), // admin panel

  register: (input: { name: string; email: string; phone: string; password: string }) => apiClient.post<Customer>("/auth/register", input).then((r) => r.data),
  login: (email: string, password: string) => apiClient.post<Customer>("/auth/login", { email, password }).then((r) => r.data),

  requestOtp: (phone: string) => apiClient.post<{ sent: boolean; resendAfterSec: number }>("/auth/otp/request", { phone }).then((r) => r.data),
  verifyOtp: (phone: string, code: string, name?: string) => apiClient.post<Customer>("/auth/otp/verify", { phone, code, name: name || undefined }).then((r) => r.data),
  logout: () => apiClient.post("/auth/logout").then(() => undefined).catch(() => undefined),

  /** The signed-in customer. Returns undefined when the session ended (signed out or expired). */
  async getById(_id?: string): Promise<Customer | undefined> {
    try { return (await apiClient.get<Customer>("/me")).data; }
    catch (e) { if (e instanceof ApiError && e.status === 401) return undefined; throw e; }
  },

  /** Profile edit, or removing one saved address (the server keeps the address list safe). */
  async save(c: Customer) {
    const current = await customersService.getById();
    if (current && c.addresses.length < current.addresses.length) {
      const gone = current.addresses.findIndex((a, i) => c.addresses[i]?.fullAddress !== a.fullAddress);
      if (gone >= 0) return (await apiClient.delete<Customer>(`/me/addresses/${gone}`)).data;
    }
    return (await apiClient.patch<Customer>("/me", { name: c.name, email: c.email || null })).data;
  },

  addAddress: (_customerId: string, address: OrderAddress) => apiClient.post("/me/addresses", address).then(() => undefined),
};