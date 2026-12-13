import { and, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";
import { audit, isUniqueViolation } from "@/lib/audit";
import { getDb, schema, type Tx } from "@/lib/db";
import { calculateTotals, evaluateCoupon, findFreeDeliveryCampaign, unitPriceOf, type CartLine } from "@/lib/domain/pricing";
import { cleanText } from "@/lib/domain/sanitize";
import { allowedNext, statusFlow } from "@/lib/domain/status";
import { dhakaDay } from "@/lib/domain/time";
import type { OrderItem, OrderStatus } from "@/lib/domain/types";
import { deliveryZones, resolveAddressNames, resolveZone } from "@/lib/domain/locations";
import { env } from "@/lib/env";
import { badRequest, conflict, forbidden, HttpError, notFound, tooMany, unauthorized } from "@/lib/errors";
import { newId } from "@/lib/security/crypto";
import { toOrder } from "@/lib/serialize";
import type { z } from "zod";
import type { placeOrderInput } from "@/lib/validation";

export type PlaceOrderBody = z.infer<typeof placeOrderInput>;
const OPEN_STATES = ["order_placed"];

/**
 * Place a Cash-on-Delivery order. EVERYTHING that matters is decided here on the server:
 * prices come from the database, stock is decremented atomically (cannot go below zero),
 * coupons are re-validated and counted atomically, delivery is priced from the address.
 * Nothing the browser sends about money is trusted.
 */
export async function placeOrder(body: PlaceOrderBody, meta: { ip: string; customerId?: string; idempotencyKey?: string }) {
  const e = env();
  if (e.REQUIRE_CUSTOMER_LOGIN_FOR_ORDERS && !meta.customerId) throw unauthorized("Please sign in to place an order.");
  if (meta.idempotencyKey && !/^[A-Za-z0-9_-]{16,80}$/.test(meta.idempotencyKey)) throw badRequest("Invalid Idempotency-Key.");

  const db = await getDb();
  const phone = body.customer.phone;

  // A repeated request (double click, flaky network retry) returns the first order instead of creating a second.
  if (meta.idempotencyKey) {
    const [prior] = await db.select().from(schema.orders).where(eq(schema.orders.idempotencyKey, meta.idempotencyKey)).limit(1);
    if (prior) {
      if (prior.customerPhone !== phone) throw conflict("That Idempotency-Key was already used.");
      return toOrder(prior);
    }
  }

  const names = resolveAddressNames(body.address.divisionId, body.address.districtId, body.address.upazilaId);
  if (!names) throw badRequest("Please choose a valid division, district and upazila.");

  // Cash-on-delivery fraud brake: too many unconfirmed orders from one number.
  const since = new Date(Date.now() - 24 * 3600_000);
  const [{ n: open }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.orders)
    .where(and(eq(schema.orders.customerPhone, phone), inArray(schema.orders.status, OPEN_STATES), gte(schema.orders.createdAt, since)));
  if (open >= e.MAX_OPEN_ORDERS_PER_PHONE) throw tooMany(3600, "You already have several orders waiting for confirmation. Please wait for our call before ordering again.");

  // Merge repeated lines (same product + same options) so stock is checked once per product.
  const wanted = new Map<string, { productId: string; quantity: number; selectedVariants: Record<string, string> }>();
  const perProduct = new Map<string, number>();
  for (const it of body.items) {
    const key = `${it.productId}|${JSON.stringify(Object.entries(it.selectedVariants).sort())}`;
    const cur = wanted.get(key);
    if (cur) cur.quantity += it.quantity; else wanted.set(key, { ...it });
    perProduct.set(it.productId, (perProduct.get(it.productId) ?? 0) + it.quantity);
  }
  for (const q of perProduct.values()) if (q > 50) throw badRequest("Too many of one item in a single order.");

  let created: typeof schema.orders.$inferSelect;
  try {
    created = await db.transaction(async (tx) => {
      const ids = [...perProduct.keys()];
      const prods = await tx.select().from(schema.products).where(inArray(schema.products.id, ids));
      const byId = new Map(prods.map((p) => [p.id, p]));

      const lines: CartLine[] = [];
      const items: OrderItem[] = [];
      for (const w of wanted.values()) {
        const p = byId.get(w.productId);
        if (!p || p.status !== "active") throw conflict("One of the items in your bag is no longer available.");
        // Options must be exactly the product's real options (no invented sizes or colours).
        const groups = p.variants;
        for (const g of groups) {
          const chosen = w.selectedVariants[g.name];
          if (!chosen || !g.options.includes(chosen)) throw badRequest(`Please choose a ${g.name} for ${p.name}.`);
        }
        for (const k of Object.keys(w.selectedVariants)) if (!groups.some((g) => g.name === k)) throw badRequest("Invalid product option.");
        const price = unitPriceOf(p);
        lines.push({ productId: p.id, categoryId: p.categoryId, unitPrice: price, quantity: w.quantity });
        items.push({ productId: p.id, name: p.name, image: p.images[0] ?? "", quantity: w.quantity, unitPrice: price, selectedVariants: w.selectedVariants });
      }

      // Coupon: lock the row, re-check every rule, then count the use atomically.
      let couponDiscount = 0;
      let appliedCode: string | null = null;
      if (body.couponCode) {
        const [coupon] = await tx.select().from(schema.coupons).where(eq(schema.coupons.code, body.couponCode.trim().toUpperCase())).for("update").limit(1);
        const result = evaluateCoupon(coupon, lines);
        if (!result.ok) throw badRequest(result.error);
        const used = await tx.update(schema.coupons).set({ usedCount: sql`${schema.coupons.usedCount} + 1` })
          .where(and(eq(schema.coupons.id, coupon.id), sql`${schema.coupons.usedCount} < ${schema.coupons.usageLimit}`)).returning({ id: schema.coupons.id });
        if (!used.length) throw badRequest("This coupon has reached its usage limit.");
        couponDiscount = result.discount;
        appliedCode = coupon.code;
      }

      const campaigns = await tx.select().from(schema.campaigns).where(eq(schema.campaigns.active, true));
      const zone = resolveZone(body.address.districtId, body.address.upazilaId);
      const totals = calculateTotals({ lines, couponDiscount, deliveryFee: deliveryZones[zone].charge, freeDelivery: Boolean(findFreeDeliveryCampaign(campaigns, lines)) });

      // Stock: one guarded UPDATE per product. If another buyer took the last unit, this matches zero rows.
      for (const [productId, qty] of perProduct) {
        const ok = await tx.update(schema.products).set({ stock: sql`${schema.products.stock} - ${qty}`, sold: sql`${schema.products.sold} + ${qty}` })
          .where(and(eq(schema.products.id, productId), sql`${schema.products.stock} >= ${qty}`)).returning({ id: schema.products.id });
        if (!ok.length) throw conflict(`Sorry, ${byId.get(productId)!.name} doesn't have enough stock.`);
      }

      // Order number NB-YYYYMMDD-0001 (Dhaka day). The upsert is atomic, so two orders never share a number.
      const day = dhakaDay().replace(/-/g, "");
      const [counter] = await tx.insert(schema.orderCounters).values({ day, n: 1 })
        .onConflictDoUpdate({ target: schema.orderCounters.day, set: { n: sql`${schema.orderCounters.n} + 1` } }).returning({ n: schema.orderCounters.n });

      // Link to an account by phone when one exists; optionally remember the address for signed-in customers.
      let customerId = meta.customerId ?? null;
      if (!customerId) {
        const [c] = await tx.select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.phone, phone)).limit(1);
        customerId = c?.id ?? null;
      }
      const address = {
        ...names, divisionId: body.address.divisionId, districtId: body.address.districtId, upazilaId: body.address.upazilaId,
        area: cleanText(body.address.area, 200), fullAddress: cleanText(body.address.fullAddress, 500),
        postalCode: body.address.postalCode ? cleanText(body.address.postalCode, 10) : undefined,
        instructions: body.address.instructions ? cleanText(body.address.instructions, 500) : undefined,
      };
      if (meta.customerId && body.saveAddress) {
        const [c] = await tx.select().from(schema.customers).where(eq(schema.customers.id, meta.customerId)).for("update").limit(1);
        if (c && c.addresses.length < 10 && !c.addresses.some((a) => a.fullAddress === address.fullAddress)) {
          await tx.update(schema.customers).set({ addresses: [...c.addresses, address] }).where(eq(schema.customers.id, c.id));
        }
      }

      const now = new Date();
      const [row] = await tx.insert(schema.orders).values({
        id: newId("ord"), orderNumber: `NB-${day}-${String(counter.n).padStart(4, "0")}`, customerId,
        customerName: cleanText(body.customer.fullName, 100), customerPhone: phone, customerEmail: body.customer.email ?? null,
        address, items, ...totals, couponCode: appliedCode, paymentMethod: "cod", zone, status: "order_placed",
        statusHistory: [{ status: "order_placed", at: now.toISOString(), actor: "customer" }], notes: [],
        idempotencyKey: meta.idempotencyKey ?? null, createdIp: meta.ip.slice(0, 64),
      }).returning();
      return row;
    });
  } catch (err) {
    if (isUniqueViolation(err) && meta.idempotencyKey) {
      const [prior] = await db.select().from(schema.orders).where(eq(schema.orders.idempotencyKey, meta.idempotencyKey)).limit(1);
      if (prior && prior.customerPhone === phone) return toOrder(prior);
    }
    throw err;
  }
  await audit({ actorType: meta.customerId ? "customer" : "system", actorId: meta.customerId ?? null, action: "order.place", entity: "order", entityId: created.id, ip: meta.ip });
  return toOrder(created);
}

/** Preview a coupon against REAL prices. Used by the bag/checkout "Apply" button. */
export async function previewCoupon(code: string, items: { productId: string; quantity: number }[]) {
  const db = await getDb();
  const prods = await db.select().from(schema.products).where(and(inArray(schema.products.id, items.map((i) => i.productId)), eq(schema.products.status, "active")));
  const byId = new Map(prods.map((p) => [p.id, p]));
  const lines: CartLine[] = [];
  for (const i of items) {
    const p = byId.get(i.productId);
    if (!p) throw badRequest("One of the items in your bag is no longer available.");
    lines.push({ productId: p.id, categoryId: p.categoryId, unitPrice: unitPriceOf(p), quantity: i.quantity });
  }
  const [coupon] = await db.select().from(schema.coupons).where(eq(schema.coupons.code, code.trim().toUpperCase())).limit(1);
  const r = evaluateCoupon(coupon, lines);
  // Same status code for every failure so the endpoint cannot be used to map which codes exist vs. expired.
  if (!r.ok) throw badRequest(r.error);
  return { ok: true as const, code: r.coupon.code, type: r.coupon.type, discount: r.discount };
}

/** Apply one allowed status move. Caller must hold the row lock (SELECT ... FOR UPDATE). */
async function transition(tx: Tx, order: typeof schema.orders.$inferSelect, status: OrderStatus, actor: string, note?: string) {
  if (!allowedNext(order.status as OrderStatus).includes(status)) throw conflict("That status change isn't allowed.");
  if (status === "cancelled") {
    // Put the items back on the shelf and give the coupon use back.
    for (const it of order.items) {
      await tx.update(schema.products).set({ stock: sql`${schema.products.stock} + ${it.quantity}`, sold: sql`GREATEST(${schema.products.sold} - ${it.quantity}, 0)` }).where(eq(schema.products.id, it.productId));
    }
    if (order.couponCode) await tx.update(schema.coupons).set({ usedCount: sql`GREATEST(${schema.coupons.usedCount} - 1, 0)` }).where(eq(schema.coupons.code, order.couponCode));
  }
  const history = [...order.statusHistory, { status, at: new Date().toISOString(), actor, ...(note ? { note: cleanText(note, 500) } : {}) }];
  const [row] = await tx.update(schema.orders).set({ status, statusHistory: history, updatedAt: new Date() }).where(eq(schema.orders.id, order.id)).returning();
  return row;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus, actor: { id: string; label: string; ip?: string }, note?: string) {
  const db = await getDb();
  const row = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update").limit(1);
    if (!o) throw notFound("Order not found.");
    return transition(tx, o, status, actor.label, note);
  });
  await audit({ actorType: actor.label === "courier" ? "system" : "admin", actorId: actor.id, action: "order.status", entity: "order", entityId: orderId, ip: actor.ip, meta: { status } });
  return toOrder(row);
}

/** Walk an order forward, one allowed step at a time, until it reaches `target` (used by courier sync). */
export async function advanceOrderTo(orderId: string, target: OrderStatus, actor: string) {
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [o0] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update").limit(1);
    if (!o0) return;
    let o = o0;
    while (statusFlow.indexOf(o.status as OrderStatus) >= 0 && statusFlow.indexOf(o.status as OrderStatus) < statusFlow.indexOf(target)) {
      o = await transition(tx, o, statusFlow[statusFlow.indexOf(o.status as OrderStatus) + 1], actor);
    }
  });
}

export async function addOrderNote(orderId: string, note: string, admin: { id: string; name: string; ip?: string }) {
  const db = await getDb();
  const line = `${new Date().toISOString().slice(0, 16).replace("T", " ")} ${admin.name}: ${cleanText(note, 1000)}`;
  const rows = await db.update(schema.orders).set({ notes: sql`${schema.orders.notes} || ${JSON.stringify([line])}::jsonb`, updatedAt: new Date() }).where(eq(schema.orders.id, orderId)).returning();
  if (!rows.length) throw notFound("Order not found.");
  await audit({ actorType: "admin", actorId: admin.id, action: "order.note", entity: "order", entityId: orderId, ip: admin.ip });
  return toOrder(rows[0]);
}

/** Customer tracking: order number + phone. One generic error for every miss (no hints). */
export async function trackOrder(orderNumber: string, phone: string) {
  const db = await getDb();
  const [o] = await db.select().from(schema.orders).where(and(eq(schema.orders.orderNumber, orderNumber.trim().toUpperCase()), eq(schema.orders.customerPhone, phone))).limit(1);
  if (!o) throw new HttpError(404, "not_found", "We couldn't find an order with those details.");
  return o;
}

export async function listOrders(opts: { status?: string; q?: string; limit: number; offset: number }) {
  const db = await getDb();
  const where = and(
    opts.status ? eq(schema.orders.status, opts.status) : undefined,
    opts.q ? or(ilike(schema.orders.orderNumber, `%${opts.q.replace(/[%_\\]/g, "")}%`), ilike(schema.orders.customerPhone, `%${opts.q.replace(/[%_\\]/g, "")}%`), ilike(schema.orders.customerName, `%${opts.q.replace(/[%_\\]/g, "")}%`)) : undefined,
  );
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.orders).where(where);
  const rows = await db.select().from(schema.orders).where(where).orderBy(desc(schema.orders.createdAt)).limit(opts.limit).offset(opts.offset);
  return { rows: rows.map(toOrder), total: n };
}

export async function getOrder(id: string) {
  const db = await getDb();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id)).limit(1);
  if (!o) throw notFound("Order not found.");
  return toOrder(o);
}

export { forbidden };
