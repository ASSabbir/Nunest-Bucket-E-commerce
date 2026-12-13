import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, jsonb, pgTable, real, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { OrderAddress, OrderItem, StatusEntry } from "../domain/types";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();

// ───────────────────────── People & sessions ─────────────────────────

export const admins = pgTable("admins", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("staff"), // owner | manager | staff
  passwordHash: text("password_hash").notNull(),
  passwordChangedAt: ts("password_changed_at").notNull().defaultNow(),
  mfaEnabled: boolean("mfa_enabled").notNull().default(false),
  mfaSecretEnc: text("mfa_secret_enc"), // AES-256-GCM encrypted
  recoveryHashes: jsonb("recovery_hashes").$type<string[]>().notNull().default([]),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: ts("locked_until"),
  disabled: boolean("disabled").notNull().default(false),
  lastLoginAt: ts("last_login_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("admins_email_uq").on(t.email)]);

export const customers = pgTable("customers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(), // normalised 01XXXXXXXXX
    email: text("email"),
  passwordHash: text("password_hash"), // null for accounts that only ever used the SMS code
  addresses: jsonb("addresses").$type<OrderAddress[]>().notNull().default([]),
  phoneVerifiedAt: ts("phone_verified_at"),
  disabled: boolean("disabled").notNull().default(false),
  lastLoginAt: ts("last_login_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("customers_phone_uq").on(t.phone), uniqueIndex("customers_email_uq").on(sql`lower(${t.email})`)]);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  subjectType: text("subject_type").notNull(), // admin | customer
  subjectId: text("subject_id").notNull(),
  refreshHash: text("refresh_hash").notNull(),
  prevRefreshHash: text("prev_refresh_hash"),
  rotatedAt: ts("rotated_at"),
  createdAt: createdAt(),
  lastUsedAt: ts("last_used_at").notNull().defaultNow(),
  idleExpiresAt: ts("idle_expires_at").notNull(),
  expiresAt: ts("expires_at").notNull(),
  revokedAt: ts("revoked_at"),
  ip: text("ip"),
  userAgent: text("user_agent"),
}, (t) => [index("sessions_subject_idx").on(t.subjectType, t.subjectId)]);

// ───────────────────────── Catalogue ─────────────────────────

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description").notNull().default(""),
  image: text("image").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  seo: jsonb("seo").$type<{ title?: string; description?: string }>(),
}, (t) => [uniqueIndex("categories_slug_uq").on(t.slug)]);

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  categoryId: text("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
  description: text("description").notNull().default(""),
  specifications: jsonb("specifications").$type<{ label: string; value: string }[]>().notNull().default([]),
  price: integer("price").notNull(),
  salePrice: integer("sale_price"),
  stock: integer("stock").notNull().default(0),
  images: jsonb("images").$type<string[]>().notNull().default([]),
  videos: jsonb("videos").$type<string[]>().notNull().default([]),
  variants: jsonb("variants").$type<{ name: string; options: string[] }[]>().notNull().default([]),
  isFeatured: boolean("is_featured").notNull().default(false),
  isBestSeller: boolean("is_best_seller").notNull().default(false),
  isNewArrival: boolean("is_new_arrival").notNull().default(false),
  isFreeDelivery: boolean("is_free_delivery").notNull().default(false),
  status: text("status").notNull().default("draft"), // active | draft
  rating: real("rating").notNull().default(0),
  reviews: jsonb("reviews").$type<{ id: string; author: string; rating: number; comment: string; date: string }[]>().notNull().default([]),
  sold: integer("sold").notNull().default(0),
  seo: jsonb("seo").$type<{ title?: string; description?: string }>(),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("products_slug_uq").on(t.slug),
  index("products_category_idx").on(t.categoryId),
  index("products_status_idx").on(t.status),
  // The database itself refuses negative stock, so overselling is impossible even if code has a bug.
  check("products_stock_nonneg", sql`${t.stock} >= 0`),
  check("products_price_nonneg", sql`${t.price} >= 0`),
]);

export const sliders = pgTable("sliders", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  heading: text("heading").notNull().default(""),
  subtitle: text("subtitle").notNull().default(""),
  desktopImage: text("desktop_image").notNull().default(""),
  mobileImage: text("mobile_image").notNull().default(""),
  ctaText: text("cta_text").notNull().default(""),
  ctaUrl: text("cta_url").notNull().default(""),
  position: integer("position").notNull().default(0),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  active: boolean("active").notNull().default(true),
  placement: text("placement"),
});

export const announcements = pgTable("announcements", {
  id: text("id").primaryKey(),
  text: text("text").notNull(),
  link: text("link"),
  active: boolean("active").notNull().default(true),
  position: integer("position").notNull().default(0),
});

export const coupons = pgTable("coupons", {
  id: text("id").primaryKey(),
  code: text("code").notNull(), // stored upper-case
  type: text("type").notNull(), // fixed | percentage
  value: integer("value").notNull(),
  minimumOrder: integer("minimum_order").notNull().default(0),
  maximumDiscount: integer("maximum_discount").notNull().default(0),
  usageLimit: integer("usage_limit").notNull().default(0),
  usedCount: integer("used_count").notNull().default(0),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  active: boolean("active").notNull().default(true),
  restrictions: jsonb("restrictions").$type<{ productIds?: string[]; categoryIds?: string[] }>(),
}, (t) => [uniqueIndex("coupons_code_uq").on(t.code), check("coupons_used_nonneg", sql`${t.usedCount} >= 0`)]);

export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  productIds: jsonb("product_ids").$type<string[]>().notNull().default([]),
  minimumOrderAmount: integer("minimum_order_amount").notNull().default(0),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  active: boolean("active").notNull().default(true),
});

// ───────────────────────── Orders & shipping ─────────────────────────

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  orderNumber: text("order_number").notNull(),
  customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  address: jsonb("address").$type<OrderAddress>().notNull(),
  items: jsonb("items").$type<OrderItem[]>().notNull(), // price snapshot at purchase time
  subtotal: integer("subtotal").notNull(),
  couponCode: text("coupon_code"),
  couponDiscount: integer("coupon_discount").notNull().default(0),
  deliveryFee: integer("delivery_fee").notNull(),
  freeDeliveryDiscount: integer("free_delivery_discount").notNull().default(0),
  total: integer("total").notNull(),
  paymentMethod: text("payment_method").notNull().default("cod"),
  zone: text("zone").notNull(),
  status: text("status").notNull().default("order_placed"),
  statusHistory: jsonb("status_history").$type<StatusEntry[]>().notNull().default([]),
  notes: jsonb("notes").$type<string[]>().notNull().default([]),
  idempotencyKey: text("idempotency_key"),
  createdIp: text("created_ip"),
  createdAt: createdAt(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("orders_number_uq").on(t.orderNumber),
  uniqueIndex("orders_idem_uq").on(t.idempotencyKey),
  index("orders_phone_idx").on(t.customerPhone),
  index("orders_status_idx").on(t.status),
  index("orders_created_idx").on(t.createdAt),
  check("orders_total_nonneg", sql`${t.total} >= 0`),
]);

export const orderCounters = pgTable("order_counters", {
  day: text("day").primaryKey(), // YYYYMMDD (Dhaka time)
  n: integer("n").notNull().default(0),
});

export const shipments = pgTable("shipments", {
  id: text("id").primaryKey(),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  consignmentId: text("consignment_id").notNull(),
  trackingStatus: text("tracking_status").notNull(),
  history: jsonb("history").$type<{ status: string; at: string }[]>().notNull().default([]),
  live: boolean("live").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index("shipments_order_idx").on(t.orderId)]);

// ───────────────────────── Misc ─────────────────────────

export const contactMessages = pgTable("contact_messages", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  ip: text("ip"),
  handled: boolean("handled").notNull().default(false),
  createdAt: createdAt(),
});

export const subscribers = pgTable("subscribers", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("subscribers_email_uq").on(t.email)]);

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  at: ts("at").notNull().defaultNow(),
  actorType: text("actor_type").notNull(), // admin | customer | system
  actorId: text("actor_id"),
  action: text("action").notNull(),
  entity: text("entity"),
  entityId: text("entity_id"),
  ip: text("ip"),
  meta: jsonb("meta").$type<Record<string, unknown>>(),
}, (t) => [index("audit_at_idx").on(t.at), index("audit_actor_idx").on(t.actorType, t.actorId)]);
