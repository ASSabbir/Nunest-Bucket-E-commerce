export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { categoriesCrud } from "@/services/catalog";

export const GET = categoriesCrud.list;
