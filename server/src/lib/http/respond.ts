import { NextResponse } from "next/server";
import { clearAuthCookies, setAuthCookies, type Subject, type Tokens } from "../security/session";

export function withCookies(data: unknown, subject: Subject, tokens: Tokens, requestId?: string) {
  const res = NextResponse.json(data, { headers: { "Cache-Control": "no-store", ...(requestId ? { "X-Request-Id": requestId } : {}) } });
  setAuthCookies(res, subject, tokens);
  return res;
}

export function clearCookies(subject: Subject, data: unknown = { ok: true }) {
  const res = NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  clearAuthCookies(res, subject);
  return res;
}
