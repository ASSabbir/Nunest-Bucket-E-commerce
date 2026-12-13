export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { locations } from "@/lib/domain/locations";
import { route } from "@/lib/http/handler";

export const GET = route({ cache: "public, max-age=3600, s-maxage=86400", limit: { name: "pub-read", max: 1200, windowSec: 60 } }, async () => locations());
