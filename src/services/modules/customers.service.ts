import { dataAdapter } from "../adapters";
import type { Customer, OrderAddress } from "@/types";

// Demo accounts are phone-based. No password is stored anywhere.
const normalise = (phone: string) => phone.replace(/^\+?88/, "");

export const customersService = {
  list: () => dataAdapter.customers.list(),
  async getById(id: string) {
    return (await dataAdapter.customers.list()).find((c) => c.id === id);
  },
  async login(phone: string) {
    const found = (await dataAdapter.customers.list()).find((c) => normalise(c.phone) === normalise(phone));
    if (!found) throw new Error("No account with that number. Create one first.");
    return found;
  },
  async register(input: { name: string; phone: string; email?: string }) {
    const all = await dataAdapter.customers.list();
    if (all.some((c) => normalise(c.phone) === normalise(input.phone))) {
      throw new Error("An account with that number already exists. Try signing in.");
    }
    const customer: Customer = {
      id: `cus-${Date.now()}`, name: input.name, phone: normalise(input.phone), email: input.email || undefined,
      addresses: [], createdAt: new Date().toISOString(),
    };
    return dataAdapter.customers.upsert(customer);
  },
  save: (c: Customer) => dataAdapter.customers.upsert(c),
  async addAddress(customerId: string, address: OrderAddress) {
    const c = await customersService.getById(customerId);
    if (c) await dataAdapter.customers.upsert({ ...c, addresses: [...c.addresses, address] });
  },
};
