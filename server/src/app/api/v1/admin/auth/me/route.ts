export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { route } from "@/lib/http/handler";

/** Who am I? The admin UI calls this on load to decide whether to show the login page. */
export const GET = route({ auth: "admin" }, async ({ admin }) => ({ id: admin.id, email: admin.email, name: admin.name, role: admin.role }));
