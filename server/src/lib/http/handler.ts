import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "../db";
import { env } from "../env";
import { HttpError, badRequest, forbidden, unauthorized } from "../errors";
import { log } from "../log";
import type { Role } from "../domain/types";
import { clientIp } from "../security/ip";
import { rateLimit } from "../security/ratelimit";
import { authenticate } from "../security/session";
import { eq } from "drizzle-orm";

export interface AdminCtx { id: string; email: string; name: string; role: Role; sid: string }
export interface CustomerCtx { id: string; sid: string }

export interface Ctx<B> {
  req: NextRequest; ip: string; requestId: string; body: B;
  params: Record<string, string>; query: URLSearchParams;
  admin: AdminCtx; customer: CustomerCtx;
}

interface Opts<S extends z.ZodType | undefined> {
  auth?: "public" | "customer" | "admin";
  roles?: Role[];                       // admin routes only; default = any admin role
  body?: S;                             // zod schema for the JSON body
  limit?: { name: string; max: number; windowSec: number; sensitive?: boolean; by?: "ip" | "user" };
  cache?: string;                       // Cache-Control for success responses (default: no-store)
}

type Handler<S extends z.ZodType | undefined> = (c: Ctx<S extends z.ZodType ? z.infer<S> : undefined>) => Promise<unknown | Response>;
const UNSAFE = new Set(["POST", "PUT", "PATCH", "DELETE"]);
export const MAX_JSON_BYTES = 256 * 1024;

const json = (data: unknown, status: number, headers: Record<string, string> = {}) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

function checkOrigin(req: NextRequest) {
  if (!UNSAFE.has(req.method)) return;
  const origin = req.headers.get("origin");
  const hasCookie = req.cookies.size > 0;
  if (origin) {
    if (!env().origins.includes(origin.replace(/\/$/, ""))) throw forbidden("Request origin is not allowed.");
    return;
  }
  // No Origin header: only non-browser clients do that. A browser sending cookies must say where it came from.
  const site = req.headers.get("sec-fetch-site");
  if (hasCookie && site && site !== "same-origin" && site !== "none") throw forbidden("Request origin is not allowed.");
}

async function readBody(req: NextRequest): Promise<unknown> {
  const ct = req.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().startsWith("application/json")) throw new HttpError(415, "unsupported_media_type", "Send JSON with Content-Type: application/json.");
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_JSON_BYTES) throw new HttpError(413, "too_large", "Request is too large.");
  const text = await req.text();
  if (text.length > MAX_JSON_BYTES) throw new HttpError(413, "too_large", "Request is too large.");
  try { return JSON.parse(text); } catch { throw badRequest("Request body is not valid JSON."); }
}

/** Builds a Next.js route handler with auth, CSRF/origin check, rate limiting, validation and safe errors. */
export function route<S extends z.ZodType | undefined = undefined>(opts: Opts<S>, handler: Handler<S>) {
  return async (req: NextRequest, rc: { params: Promise<Record<string, string>> }): Promise<Response> => {
    const requestId = randomUUID();
    const started = Date.now();
    let status = 500;
    try {
      env(); // fail fast with a clear message on bad configuration
      const ip = clientIp(req);
      checkOrigin(req);

      const ctx = { req, ip, requestId, params: (await rc?.params) ?? {}, query: req.nextUrl.searchParams } as Ctx<unknown>;

      if (opts.limit && opts.limit.by !== "user") await rateLimit(opts.limit.name, ip, opts.limit.max, opts.limit.windowSec, opts.limit.sensitive);

      const kind = opts.auth ?? "public";
      if (kind === "customer") {
        const a = await authenticate(req, "customer");
        if (!a) throw unauthorized();
        ctx.customer = { id: a.sub, sid: a.sid };
        if (opts.limit?.by === "user") await rateLimit(opts.limit.name, a.sub, opts.limit.max, opts.limit.windowSec, opts.limit.sensitive);
      } else if (kind === "admin") {
        const a = await authenticate(req, "admin");
        if (!a) throw unauthorized();
        const db = await getDb();
        const [adm] = await db.select().from(schema.admins).where(eq(schema.admins.id, a.sub)).limit(1);
        if (!adm || adm.disabled) throw unauthorized();
        if (opts.roles && !opts.roles.includes(adm.role as Role)) throw forbidden();
        ctx.admin = { id: adm.id, email: adm.email, name: adm.name, role: adm.role as Role, sid: a.sid };
        if (opts.limit?.by === "user") await rateLimit(opts.limit.name, adm.id, opts.limit.max, opts.limit.windowSec, opts.limit.sensitive);
      }

      if (opts.body) {
        const parsed = opts.body.safeParse(await readBody(req));
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          throw badRequest(first ? `${first.path.join(".") || "body"}: ${first.message}` : "Invalid request.", parsed.error.issues.slice(0, 10).map((i) => ({ path: i.path.join("."), message: i.message })));
        }
        ctx.body = parsed.data;
      } else if (UNSAFE.has(req.method) && req.headers.get("content-length") && Number(req.headers.get("content-length")) > 0 && !(req.headers.get("content-type") ?? "").startsWith("multipart/")) {
        // Bodies we do not expect are ignored but must stay small.
        if (Number(req.headers.get("content-length")) > MAX_JSON_BYTES) throw new HttpError(413, "too_large", "Request is too large.");
      }

      const out = await handler(ctx as Ctx<S extends z.ZodType ? z.infer<S> : undefined>);
      if (out instanceof Response) { status = out.status; out.headers.set("X-Request-Id", requestId); return out; }
      status = 200;
      return json(out ?? { ok: true }, 200, { "X-Request-Id": requestId, ...(opts.cache ? { "Cache-Control": opts.cache } : {}) });
    } catch (e) {
      if (e instanceof HttpError) {
        status = e.status;
        return json({ error: e.code, message: e.message, ...(e.details ? { details: e.details } : {}) }, e.status, { ...e.headers, "X-Request-Id": requestId });
      }
      log.error("unhandled", { requestId, path: req.nextUrl.pathname, method: req.method, err: e instanceof Error ? e.message : String(e), stack: env().isProd ? undefined : (e as Error)?.stack });
      return json({ error: "server_error", message: "Something went wrong. Please try again.", requestId }, 500, { "X-Request-Id": requestId });
    } finally {
      if (req.nextUrl.pathname !== "/api/v1/health") log.info("req", { requestId, m: req.method, p: req.nextUrl.pathname, s: status, ms: Date.now() - started });
    }
  };
}

/** Pass-through OPTIONS: CORS is answered in middleware, this keeps Next from returning 405 elsewhere. */
export const optionsOk = () => new NextResponse(null, { status: 204 });
