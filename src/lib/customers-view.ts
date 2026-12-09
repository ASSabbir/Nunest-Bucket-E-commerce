import type { Customer, Order } from "@/types";

export interface CustomerRow {
  key: string; name: string; phone: string; email?: string;
  kind: "Account" | "Guest"; joined?: string;
  orders: Order[]; spent: number; lastOrderAt?: string; itemsOrdered: string;
}

const phoneKey = (p: string) => p.replace(/^\+?88/, "");

/** Everyone who ever ordered: registered accounts plus guest buyers (found by phone number in orders). */
export function buildCustomerRows(customers: Customer[], orders: Order[]): CustomerRow[] {
  const byPhone = new Map<string, CustomerRow>();

  for (const c of customers) {
    byPhone.set(phoneKey(c.phone), { key: c.id, name: c.name, phone: c.phone, email: c.email, kind: "Account", joined: c.createdAt, orders: [], spent: 0, itemsOrdered: "" });
  }
  for (const o of orders) {
    const k = phoneKey(o.customer.phone);
    const row = byPhone.get(k) ?? { key: `guest-${k}`, name: o.customer.fullName, phone: o.customer.phone, email: o.customer.email, kind: "Guest" as const, orders: [], spent: 0, itemsOrdered: "" };
    row.orders.push(o);
    byPhone.set(k, row);
  }

  return [...byPhone.values()].map((row) => {
    row.orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const counted = row.orders.filter((o) => o.status !== "cancelled" && o.status !== "returned");
    row.spent = counted.reduce((s, o) => s + o.total, 0);
    row.lastOrderAt = row.orders[0]?.createdAt;
    // Short "what they bought" text: total quantity per product, biggest first.
    const qty = new Map<string, number>();
    counted.forEach((o) => o.items.forEach((i) => qty.set(i.name, (qty.get(i.name) ?? 0) + i.quantity)));
    row.itemsOrdered = [...qty.entries()].sort((a, b) => b[1] - a[1]).map(([n, q]) => `${n} × ${q}`).join("; ");
    return row;
  }).sort((a, b) => b.spent - a.spent);
}
