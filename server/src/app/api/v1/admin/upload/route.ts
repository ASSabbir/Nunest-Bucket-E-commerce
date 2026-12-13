export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest } from "next/server";
import { audit } from "@/lib/audit";
import { badRequest, HttpError } from "@/lib/errors";
import { route } from "@/lib/http/handler";
import { saveImage } from "@/lib/integrations/storage";

/** multipart/form-data with a "file" field. The real file type is checked from its bytes, not its name. */
export const POST = route({ auth: "admin", roles: ["owner", "manager"], limit: { name: "admin-upload", max: 60, windowSec: 600, by: "user" } }, async ({ req, admin, ip }) => {
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) throw badRequest("Send the image as multipart/form-data.");
  const len = Number(req.headers.get("content-length") ?? 0);
  if (!len) throw new HttpError(411, "length_required", "Content-Length is required.");
  if (len > 6 * 1024 * 1024) throw new HttpError(413, "too_large", "Image is larger than 5 MB.");
  const entry = (await (req as NextRequest).formData()).get("file");
  if (!entry || typeof entry === "string" || typeof (entry as Blob).arrayBuffer !== "function") throw badRequest("No file received.");
  const url = await saveImage(Buffer.from(await (entry as Blob).arrayBuffer()));
  await audit({ actorType: "admin", actorId: admin.id, action: "upload.image", ip });
  return { url };
});
