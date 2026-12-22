/** Multipart upload with the same cookie + CSRF rules as api(). */
import { ApiError } from "./api";

const BASE = import.meta.env.VITE_API_URL ?? "/api";

function csrf(): string {
  const m = document.cookie.match(/(?:^|; )csrftoken=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : "";
}

export async function uploadImage<T>(path: string, file: File): Promise<T> {
  const body = new FormData();
  body.append("image", file);
  const res = await fetch(`${BASE}${path}`, { method: "POST", credentials: "include", headers: { "X-CSRFToken": csrf(), Accept: "application/json" }, body });
  const data = res.headers.get("content-type")?.includes("json") ? await res.json() : null;
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}
