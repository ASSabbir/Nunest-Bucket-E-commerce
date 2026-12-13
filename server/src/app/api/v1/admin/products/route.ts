export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { productsCrud } from "@/services/catalog";

export const GET = productsCrud.list;
