export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { categoriesCrud } from "@/services/catalog";

export const PUT = categoriesCrud.put;
export const DELETE = categoriesCrud.del;
