import "server-only";
import { headers } from "next/headers";

function safeOrigin(value: string | undefined | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    return url.origin;
  } catch { return null; }
}

export function originFromHeaders(value: Headers) {
  const host = (value.get("x-forwarded-host") || value.get("host") || "").split(",")[0].trim();
  const protocol = (value.get("x-forwarded-proto") || "http").split(",")[0].trim();
  return safeOrigin(`${protocol}://${host}`);
}

export function requestBaseUrl(request: Request) {
  const configured = safeOrigin(process.env.BASE_URL);
  if (process.env.BASE_URL && !configured) throw new Error("BASE_URL must be an http(s) origin.");
  return configured || originFromHeaders(request.headers) || new URL(request.url).origin;
}

export async function serverBaseUrl() {
  const configured = safeOrigin(process.env.BASE_URL);
  if (process.env.BASE_URL && !configured) throw new Error("BASE_URL must be an http(s) origin.");
  return configured || originFromHeaders(await headers()) || "http://localhost:3000";
}

export function isSameOrigin(request: Request) {
  const origin = safeOrigin(request.headers.get("origin"));
  if (!origin) return false;
  const allowed = [safeOrigin(process.env.BASE_URL), originFromHeaders(request.headers), new URL(request.url).origin].filter(Boolean);
  return allowed.includes(origin);
}

export function siteName() { return process.env.SITE_NAME?.trim() || "ReviewLink"; }
