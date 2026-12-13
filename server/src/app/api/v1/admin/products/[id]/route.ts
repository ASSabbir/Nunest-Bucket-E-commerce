export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { productsCrud } from "@/services/catalog";

export const PUT = productsCrud.put;
export const DELETE = productsCrud.del;
