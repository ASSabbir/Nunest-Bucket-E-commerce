import { apiClient } from "@/services/api";

/** Uploads an image to the backend (admin only) and returns its public address. */
export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const { data } = await apiClient.post<{ url: string }>("/admin/upload", body, { headers: { "Content-Type": "multipart/form-data" } });
  return data.url;
}