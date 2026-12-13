import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminRequest } from "@/lib/server-auth";

export const runtime = "nodejs";

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif" };
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Saves an uploaded image into /public/uploads inside this project and returns its URL.
 * Works with `npm run dev` and with a self-hosted `next start` (a server with a writable disk).
 * Serverless hosts (e.g. Vercel) have no writable disk: use real storage when the backend arrives.
 */
export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const entry = (await req.formData()).get("file");
  // Duck-typing instead of `instanceof File`: the File class is not global on older Node versions.
  if (!entry || typeof entry === "string" || typeof (entry as Blob).arrayBuffer !== "function") return NextResponse.json({ error: "No file received." }, { status: 400 });
  const file = entry as Blob & { name?: string };
  const ext = ALLOWED[file.type];
  if (!ext) return NextResponse.json({ error: "Use a JPG, PNG, WebP, AVIF or GIF image." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image is larger than 5 MB." }, { status: 400 });

  const base = (file.name ?? "image").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "image";
  const name = `${Date.now()}-${base}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${name}` });
}