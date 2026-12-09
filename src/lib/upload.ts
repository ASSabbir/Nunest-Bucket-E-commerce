/** Uploads an image through /api/upload and returns the saved path (e.g. "/uploads/123-socks.jpg"). */
export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  let res: Response;
  try { res = await fetch("/api/upload", { method: "POST", body }); }
  catch { throw new Error("Could not reach the server. Is it running?"); }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401) throw new Error("Your admin session expired. Sign in again.");
  if (!res.ok) throw new Error(json.error ?? `Upload failed (${res.status}). Check the terminal for details.`);
  return json.url as string;
}