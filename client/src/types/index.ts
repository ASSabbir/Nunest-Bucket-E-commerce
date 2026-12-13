// Shared entity types. Both adapters (mock + API) must return exactly these shapes.

export interface SEO { title?: string; description?: string }
export interface VariantGroup { name: string; options: string[] }
export interface Review { id: string; author: string; rating: number; comment: string; date: string }

export interface Product {
  id: string; slug: string; name: string; categoryId: string; description: string;
  specifications: { label: string; value: string }[];
  price: number; salePrice?: number; stock: number;
  images: string[]; videos: string[]; variants: VariantGroup[];
  isFeatured: boolean; isBestSeller: boolean; isNewArrival: boolean; isFreeDelivery: boolean;
  status: "active" | "draft";
  rating: number; reviews: Review[]; sold: number; createdAt: string; seo?: SEO;
}

export interface Category {
  id: string; name: string; slug: string; description: string; image: string;
  sortOrder: number; active: boolean; seo?: SEO;
}

export interface Slider {
  id: string; title: string; heading: string; subtitle: string;
  desktopImage: string; mobileImage: string; ctaText: string; ctaUrl: string;
  position: number; startDate: string; endDate: string; active: boolean;
  /** Where it shows on the homepage: the big main banner or one of two small side banners. Missing = "main". */
    placement?: "main" | "side-top" | "side-bottom" | "poster";
}

export type CouponType = "fixed" | "percentage";
export interface Coupon {
  id: string; code: string; type: CouponType; value: number;
  minimumOrder: number; maximumDiscount: number; // 0 = no cap
  usageLimit: number; usedCount: number; startDate: string; endDate: string; active: boolean;
  restrictions?: { productIds?: string[]; categoryIds?: string[] };
}

export interface Campaign {
  id: string; title: string; productIds: string[]; minimumOrderAmount: number;
  startDate: string; endDate: string; active: boolean;
}

export type ZoneId = "inside_dhaka" | "dhaka_suburban" | "outside_dhaka";

export type OrderStatus =
  | "order_placed" | "order_confirmed" | "processing" | "ready_for_shipment"
  | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "returned";

export interface StatusEntry { status: OrderStatus; at: string; actor: string; note?: string }

export interface OrderItem {
  productId: string; name: string; image: string; quantity: number;
  unitPrice: number; selectedVariants: Record<string, string>; // price is a snapshot at purchase time
}

export interface OrderAddress {
  divisionId: string; divisionName: string; districtId: string; districtName: string;
  upazilaId: string; upazilaName: string; area: string; fullAddress: string;
  postalCode?: string; instructions?: string;
}

export interface Order {
  id: string; orderNumber: string;
  customer: { fullName: string; phone: string; email?: string };
  address: OrderAddress; items: OrderItem[];
  subtotal: number; couponCode?: string | null; couponDiscount: number;
  deliveryFee: number; freeDeliveryDiscount: number; total: number;
  paymentMethod: "cod"; zone: ZoneId; status: OrderStatus;
  statusHistory: StatusEntry[]; notes: string[]; createdAt: string;
}

export interface Customer {
  id: string; name: string; phone: string; email?: string;
  addresses: OrderAddress[]; createdAt: string;
}

export type CourierProvider = "steadfast" | "pathao" | "redx";
export interface CourierShipment {
  id: string; orderId: string; provider: CourierProvider; consignmentId: string;
  trackingStatus: string; history: { status: string; at: string }[];
  live?: boolean; // true when booked through the real courier API
}

/** A message in the top bar of the storefront (edited in Admin > Top bar). */
export interface Announcement { id: string; text: string; link?: string; active: boolean; position: number }

export interface LocationData {
  divisions: { id: string; name: string; districts: { id: string; name: string }[] }[];
  upazilas: Record<string, { id: string; name: string }[]>; // keyed by district id
}
