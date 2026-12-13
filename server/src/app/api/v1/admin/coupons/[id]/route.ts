export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { couponsCrud } from "@/services/catalog";

export const PUT = couponsCrud.put;
export const DELETE = couponsCrud.del;
