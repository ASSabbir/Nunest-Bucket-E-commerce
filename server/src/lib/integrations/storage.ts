import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { env } from "../env";
import { badRequest } from "../errors";

const MAX_BYTES = 5 * 1024 * 1024;

/** Identify the real image type from the file's first bytes. The browser-supplied type is NOT trusted. */
export function sniffImage(b: Buffer): { ext: string; mime: string } | null {
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", mime: "image/png" };
  const head = b.subarray(0, 6).toString("latin1");
  if (head === "GIF87a" || head === "GIF89a") return { ext: "gif", mime: "image/gif" };
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (b.subarray(4, 8).toString("latin1") === "ftyp" && ["avif", "avis"].includes(b.subarray(8, 12).toString("latin1"))) return { ext: "avif", mime: "image/avif" };
  return null;
}

export const UPLOAD_NAME = /^[a-f0-9]{32}\.(jpg|png|gif|webp|avif)$/;
export const MIME_BY_EXT: Record<string, string> = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", avif: "image/avif" };
export const uploadDir = () => path.join(process.cwd(), "uploads");

/** Validates and stores an image. Returns the public URL. */
export async function saveImage(data: Buffer): Promise<string> {
  if (data.length > MAX_BYTES) throw badRequest("Image is larger than 5 MB.");
  const kind = sniffImage(data);
  if (!kind) throw badRequest("Use a real JPG, PNG, WebP, AVIF or GIF image.");
  const name = `${randomBytes(16).toString("hex")}.${kind.ext}`; // unguessable, no user-controlled path
  const e = env();

  if (e.STORAGE_DRIVER === "s3") {
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    const s3 = new S3Client({ region: e.S3_REGION ?? "auto", endpoint: e.S3_ENDPOINT, forcePathStyle: Boolean(e.S3_ENDPOINT), credentials: { accessKeyId: e.S3_ACCESS_KEY_ID!, secretAccessKey: e.S3_SECRET_ACCESS_KEY! } });
    await s3.send(new PutObjectCommand({ Bucket: e.S3_BUCKET!, Key: `uploads/${name}`, Body: data, ContentType: kind.mime, CacheControl: "public, max-age=31536000, immutable" }));
    return `${e.S3_PUBLIC_URL!.replace(/\/$/, "")}/uploads/${name}`;
  }
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), data, { mode: 0o640 });
  return `${e.PUBLIC_API_URL.replace(/\/$/, "")}/uploads/${name}`;
}

export const readLocalUpload = (name: string) => readFile(path.join(uploadDir(), name));
