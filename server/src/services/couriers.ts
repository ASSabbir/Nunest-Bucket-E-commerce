import { desc, eq } from "drizzle-orm";
import { audit } from "@/lib/audit";
import { getDb, schema } from "@/lib/db";
import type { CourierProvider, OrderStatus } from "@/lib/domain/types";
import { env } from "@/lib/env";
import { badRequest, conflict, HttpError, notFound } from "@/lib/errors";
import { configuredProviders, createParcel, trackParcel } from "@/lib/integrations/couriers";
import { kv } from "@/lib/kv";
import { log } from "@/lib/log";
import { newId } from "@/lib/security/crypto";
import { toShipment } from "@/lib/serialize";
import { advanceOrderTo } from "./orders";

// Parcel journey. Each step can also move the customer-facing order status forward.
export const parcelSteps: { label: string; orderStatus?: OrderStatus }[] = [
  { label: "Parcel created" },
  { label: "Picked up", orderStatus: "shipped" },
  { label: "In transit" },
  { label: "Out for delivery", orderStatus: "out_for_delivery" },
  { label: "Delivered", orderStatus: "delivered" },
];

interface Actor { id: string; ip?: string }

export async function courierOverview() {
  const db = await getDb();
  const rows = await db.select().from(schema.shipments).orderBy(desc(schema.shipments.createdAt)).limit(2000);
  return { providers: configuredProviders(), simulationAllowed: env().ALLOW_SIMULATED_COURIERS, shipments: rows.map(toShipment) };
}

export async function bookParcel(orderId: string, provider: CourierProvider, actor: Actor) {
  const live = configuredProviders()[provider];
  if (!live && !env().ALLOW_SIMULATED_COURIERS) throw badRequest(`${provider} is not connected. Add its keys to the server settings.`);

  // One parcel per order, even if two admins click at the same moment.
  if (!(await kv().setNx(`lock:parcel:${orderId}`, "1", 60))) throw conflict("A parcel is already being created for this order.");
  try {
    const db = await getDb();
    const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).limit(1);
    if (!order) throw notFound("Order not found.");
    if (["cancelled", "returned", "delivered"].includes(order.status)) throw conflict("This order can no longer be shipped.");
    const [existing] = await db.select({ id: schema.shipments.id }).from(schema.shipments).where(eq(schema.shipments.orderId, orderId)).limit(1);
    if (existing) throw conflict("This order already has a parcel.");

    const prefix = { steadfast: "SF", pathao: "PT", redx: "RX" }[provider];
    let consignmentId = `${prefix}${Math.floor(100000 + Math.random() * 900000)}`;
    let trackingStatus = "Parcel created";
    if (live) {
      const a = order.address;
      const r = await createParcel(provider, {
        orderNumber: order.orderNumber, customerName: order.customerName, phone: order.customerPhone,
        address: `${a.fullAddress}, ${a.area}, ${a.upazilaName}, ${a.districtName}`, codAmount: order.total,
        itemCount: order.items.reduce((n, i) => n + i.quantity, 0), note: a.instructions,
      }).catch((e: Error) => { log.error("courier_create_failed", { provider, orderId, err: e.message }); throw new HttpError(502, "courier_error", `${provider} could not create the parcel: ${e.message}`); });
      consignmentId = r.consignmentId; trackingStatus = r.trackingStatus;
    }
    const [row] = await db.insert(schema.shipments).values({
      id: newId("ship"), orderId, provider, consignmentId, trackingStatus, live, history: [{ status: trackingStatus, at: new Date().toISOString() }],
    }).returning();
    await advanceOrderTo(orderId, "ready_for_shipment", "courier");
    await audit({ actorType: "admin", actorId: actor.id, action: "courier.book", entity: "shipment", entityId: row.id, ip: actor.ip, meta: { provider, live } });
    return toShipment(row);
  } finally {
    await kv().del(`lock:parcel:${orderId}`);
  }
}

async function moveShipment(id: string, status: string, actor: Actor) {
  const db = await getDb();
  const [s] = await db.select().from(schema.shipments).where(eq(schema.shipments.id, id)).limit(1);
  if (!s) throw notFound("Parcel not found.");
  if (status === s.trackingStatus) return toShipment(s);
  const target = parcelSteps.find((p) => p.label === status)?.orderStatus;
  if (target) await advanceOrderTo(s.orderId, target, "courier");
  const [row] = await db.update(schema.shipments).set({ trackingStatus: status, history: [...s.history, { status, at: new Date().toISOString() }] }).where(eq(schema.shipments.id, id)).returning();
  await audit({ actorType: "admin", actorId: actor.id, action: "courier.update", entity: "shipment", entityId: id, ip: actor.ip, meta: { status } });
  return toShipment(row);
}

/** Live parcels: ask the courier for the latest status and update the order to match. */
export async function refreshParcel(id: string, actor: Actor) {
  const db = await getDb();
  const [s] = await db.select().from(schema.shipments).where(eq(schema.shipments.id, id)).limit(1);
  if (!s) throw notFound("Parcel not found.");
  if (!s.live) throw badRequest("This is a simulated parcel. Use advance instead.");
  const status = await trackParcel(s.provider as CourierProvider, s.consignmentId);
  return moveShipment(id, status, actor);
}

/** Simulated parcels only (development/testing): move to the next step. */
export async function advanceParcel(id: string, actor: Actor) {
  const db = await getDb();
  const [s] = await db.select().from(schema.shipments).where(eq(schema.shipments.id, id)).limit(1);
  if (!s) throw notFound("Parcel not found.");
  if (s.live) throw badRequest("Live parcels update from the courier. Use refresh.");
  const next = parcelSteps[parcelSteps.findIndex((p) => p.label === s.trackingStatus) + 1];
  if (!next) return toShipment(s);
  return moveShipment(id, next.label, actor);
}
