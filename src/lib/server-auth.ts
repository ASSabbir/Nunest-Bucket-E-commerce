import type { NextRequest } from "next/server";

/**
 * Demo-level guard for admin API routes: requires the demo admin cookie.
 * Replace with a real session check when the backend and real login exist.
 */
export const isAdminRequest = (req: NextRequest) => req.cookies.get("nb_admin")?.value === "1";
