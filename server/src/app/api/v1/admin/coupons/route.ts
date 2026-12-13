export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { couponsCrud } from "@/services/catalog";

export const GET = couponsCrud.list;
