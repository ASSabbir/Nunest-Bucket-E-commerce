// Shared entity shapes. These mirror the frontend's src/types/index.ts exactly so the UI needs no changes.
export type ZoneId = "inside_dhaka" | "dhaka_suburban" | "outside_dhaka";

export type OrderStatus =
  | "order_placed" | "order_confirmed" | "processing" | "ready_for_shipment"
  | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "returned";

export interface StatusEntry { status: OrderStatus; at: string; actor: string; note?: string }

export interface OrderItem {
  productId: string; name: string; image: string; quantity: number;
  unitPrice: number; selectedVariants: Record<string, string>;
}

export interface OrderAddress {
  divisionId: string; divisionName: string; districtId: string; districtName: string;
  upazilaId: string; upazilaName: string; area: string; fullAddress: string;
  postalCode?: string; instructions?: string;
}

export type CourierProvider = "steadfast" | "pathao" | "redx";
export type Role = "owner" | "manager" | "staff";
