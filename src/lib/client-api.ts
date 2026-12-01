"use client";

export class ClientError extends Error {
  constructor(message: string, public fields: Record<string, string[]> = {}, public status = 400) { super(message); }
}

export async function api<T>(url: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { ...options, headers: { "Content-Type": "application/json", ...options.headers } }); }
  catch { throw new ClientError("We couldn't connect. Check your connection and try again."); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !url.includes("/auth/login")) window.location.assign("/admin/login");
    throw new ClientError(data.error || "Something went wrong. Please try again.", data.fields || {}, response.status);
  }
  return data as T;
}
