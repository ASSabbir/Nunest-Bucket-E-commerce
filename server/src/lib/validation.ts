import { z } from "zod";
import { isValidPhone, normalisePhone } from "./domain/phone";

// ───────── Building blocks ─────────
export const idSchema = z.string().regex(/^[a-z]{2,12}-[A-Za-z0-9_-]{1,48}$/, "Invalid id");
const text = (max: number) => z.string().trim().max(max);
const title = (max = 200) => z.string().trim().min(1).max(max);
const money = z.number().int().min(0).max(10_000_000);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const bool = z.boolean();

/** Images/videos: built-in art placeholder, a site-relative path, or an https URL. No data:, javascript:, or path tricks. */
export const mediaRef = z.string().max(500).refine(
  (s) => !s.includes("..") && !/\s/.test(s) && (/^art:[\w:#.\-]+$/.test(s) || /^\/(images|videos|uploads)\/[\w\-./]+$/.test(s) || /^https:\/\/[^\s]+$/.test(s) || /^http:\/\/localhost(:\d+)?\/[^\s]*$/.test(s)),
  "Invalid image or video reference",
);
const safeLink = z.string().max(500).refine((s) => s === "" || (/^\/[^\s]*$/.test(s) && !s.startsWith("//")) || /^https:\/\/[^\s]+$/.test(s), "Use a site path (/shop) or an https link");
const seo = z.object({ title: text(200).optional(), description: text(400).optional() }).optional().nullable();

export const phoneField = z.string().trim().refine(isValidPhone, "Enter a valid Bangladesh mobile number, like 01712345678.").transform(normalisePhone);
export const emailField = z.string().trim().toLowerCase().email("Enter a valid email.").max(254);

// ───────── Catalogue (admin) ─────────
export const productInput = z.object({
  id: idSchema,
  slug: z.string().trim().max(100).optional(),
  name: title(),
  categoryId: idSchema,
  description: z.string().max(20000).default(""),
  specifications: z.array(z.object({ label: text(100), value: text(300) })).max(50).default([]),
  price: money,
  salePrice: money.nullish(),
  stock: z.number().int().min(0).max(1_000_000),
  images: z.array(mediaRef).max(12).default([]),
  videos: z.array(mediaRef).max(5).default([]),
  variants: z.array(z.object({ name: title(50), options: z.array(title(50)).min(1).max(50) })).max(10).default([]),
  isFeatured: bool.default(false), isBestSeller: bool.default(false), isNewArrival: bool.default(false), isFreeDelivery: bool.default(false),
  status: z.enum(["active", "draft"]).default("draft"),
  rating: z.number().min(0).max(5).default(0),
  reviews: z.array(z.object({ id: text(60), author: text(100), rating: z.number().min(1).max(5), comment: text(1000), date: text(20) })).max(200).default([]),
  sold: z.number().int().min(0).max(10_000_000).default(0),
  seo,
});

export const categoryInput = z.object({
  id: idSchema, name: title(100), slug: z.string().trim().max(100).optional(),
  description: z.string().max(5000).default(""), image: mediaRef.or(z.literal("")).default(""),
  sortOrder: z.number().int().min(0).max(10000).default(0), active: bool.default(true), seo,
});

export const sliderInput = z.object({
  id: idSchema, title: title(), heading: text(200).default(""), subtitle: text(500).default(""),
  desktopImage: mediaRef.or(z.literal("")).default(""), mobileImage: mediaRef.or(z.literal("")).default(""),
  ctaText: text(60).default(""), ctaUrl: safeLink.default(""),
  position: z.number().int().min(0).max(1000).default(0), startDate: date, endDate: date, active: bool.default(true),
  placement: z.enum(["main", "side-top", "side-bottom", "poster"]).nullish(),
});

export const announcementInput = z.object({ id: idSchema, text: title(200), link: safeLink.nullish(), active: bool.default(true), position: z.number().int().min(0).max(1000).default(0) });

export const couponInput = z.object({
  id: idSchema, code: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9_-]+$/, "Letters, numbers, - and _ only").transform((s) => s.toUpperCase()),
  type: z.enum(["fixed", "percentage"]), value: z.number().int().min(1).max(10_000_000),
  minimumOrder: money.default(0), maximumDiscount: money.default(0), usageLimit: z.number().int().min(0).max(10_000_000),
  usedCount: z.number().int().min(0).max(10_000_000).default(0), startDate: date, endDate: date, active: bool.default(true),
  restrictions: z.object({ productIds: z.array(idSchema).max(500).optional(), categoryIds: z.array(idSchema).max(100).optional() }).nullish(),
}).refine((c) => c.type !== "percentage" || c.value <= 100, { message: "A percentage coupon cannot exceed 100", path: ["value"] });

export const campaignInput = z.object({
  id: idSchema, title: title(), productIds: z.array(idSchema).max(1000).default([]), minimumOrderAmount: money.default(0),
  startDate: date, endDate: date, active: bool.default(true),
});

// ───────── Customer-facing ─────────
export const addressInput = z.object({
  divisionId: z.string().min(1).max(60), districtId: z.string().min(1).max(60), upazilaId: z.string().min(1).max(80),
  area: z.string().trim().min(2).max(200), fullAddress: z.string().trim().min(5).max(500),
  postalCode: text(10).optional(), instructions: text(500).optional(),
});

export const placeOrderInput = z.object({
  customer: z.object({ fullName: z.string().trim().min(2).max(100), phone: phoneField, email: emailField.optional().or(z.literal("").transform(() => undefined)) }),
  address: addressInput,
  items: z.array(z.object({
    productId: idSchema, quantity: z.number().int().min(1).max(20),
    selectedVariants: z.record(z.string().max(50), z.string().max(50)).default({}),
  })).min(1).max(30),
  couponCode: z.string().trim().max(30).nullish(),
  saveAddress: z.boolean().optional(),
});

export const validateCouponInput = z.object({
  code: z.string().trim().min(1).max(30),
  items: z.array(z.object({ productId: idSchema, quantity: z.number().int().min(1).max(20) })).min(1).max(30),
});

export const trackInput = z.object({ orderNumber: z.string().trim().min(5).max(40), phone: phoneField });

export const contactInput = z.object({
  name: z.string().trim().min(2).max(100), email: emailField, message: z.string().trim().min(10).max(3000),
});
export const newsletterInput = z.object({ email: emailField });

export const statusInput = z.object({
  status: z.enum(["order_placed", "order_confirmed", "processing", "ready_for_shipment", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"]),
  note: text(500).optional(),
});
export const noteInput = z.object({ note: z.string().trim().min(1).max(1000) });

export const parcelInput = z.object({ orderId: idSchema, provider: z.enum(["steadfast", "pathao", "redx"]) });
