import { NextResponse, type NextRequest } from "next/server";

// Runs before every API request (Edge runtime: no database, no Node-only modules here).
// Job: strict CORS allow-list with credentials, body-size cap, and a clean answer to preflight requests.
const origins = () => (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
const UPLOAD_PATH = "/api/v1/admin/upload";
const MAX_BODY = 256 * 1024;
const MAX_UPLOAD = 6 * 1024 * 1024;

export function middleware(req: NextRequest) {
  const origin = (req.headers.get("origin") ?? "").replace(/\/$/, "");
  const allowed = origin !== "" && origins().includes(origin);

  const cors: Record<string, string> = { Vary: "Origin" };
  if (allowed) {
    cors["Access-Control-Allow-Origin"] = origin;
    cors["Access-Control-Allow-Credentials"] = "true";
    cors["Access-Control-Expose-Headers"] = "X-Request-Id, X-Total-Count, Retry-After";
  }

  if (req.method === "OPTIONS") {
    if (!allowed) return new NextResponse(null, { status: 403 });
    return new NextResponse(null, {
      status: 204,
      headers: {
        ...cors,
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Idempotency-Key",
        "Access-Control-Max-Age": "600",
      },
    });
  }

  const len = Number(req.headers.get("content-length") ?? 0);
  const cap = req.nextUrl.pathname === UPLOAD_PATH ? MAX_UPLOAD : MAX_BODY;
  if (len > cap) return NextResponse.json({ error: "too_large", message: "Request is too large." }, { status: 413, headers: cors });

  const res = NextResponse.next();
  for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
  return res;
}

export const config = { matcher: ["/api/:path*", "/uploads/:path*"] };
