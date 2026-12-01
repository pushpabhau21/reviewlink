import { clsx, type ClassValue } from "clsx";

export function cn(...values: ClassValue[]) { return clsx(values); }

export const DEFAULT_MESSAGE = "Hi! I just visited and wanted to connect.";
export const CATEGORIES = ["cafe", "restaurant", "salon", "clinic", "gym", "retail", "hotel", "other"] as const;
export const RESERVED_SLUGS = new Set(["admin", "api", "r", "q", "login", "logout", "settings", "cards", "new", "favicon", "robots"]);
export const PALETTES = [
  { name: "Lavender mint", brand: "#6d5dfc", accent: "#8ce4c2" },
  { name: "Peach sorbet", brand: "#df795c", accent: "#f7d9ac" },
  { name: "Forest morning", brand: "#28745f", accent: "#c7dfb0" },
  { name: "Rose quartz", brand: "#b75986", accent: "#ecc8df" },
  { name: "Ocean air", brand: "#3278b5", accent: "#a9dfed" },
  { name: "Golden hour", brand: "#ab7a23", accent: "#f2df9b" },
];

export function slugify(value: string) {
  return value.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
}

export function isHttpsUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; }
  catch { return false; }
}

export function normalizeInstagram(value: string): string | null {
  const input = value.trim();
  if (!input) return null;
  let handle = input.replace(/^@/, "");
  if (input.includes("://") || input.includes("/")) {
    try {
      const url = new URL(input);
      if (url.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(url.hostname.toLowerCase()) || url.username || url.password) return null;
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length !== 1) return null;
      handle = parts[0];
    } catch { return null; }
  }
  if (!/^[a-zA-Z0-9._]{1,30}$/.test(handle) || ["p", "reel", "reels", "stories", "explore", "accounts", "direct"].includes(handle.toLowerCase())) return null;
  return `https://www.instagram.com/${handle.toLowerCase()}/`;
}

export function instagramHandle(value?: string | null) {
  if (!value) return "@yourbusiness";
  return `@${value.split("/").filter(Boolean).pop() ?? "yourbusiness"}`;
}

export function whatsappUrl(number: string, message = DEFAULT_MESSAGE) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export function shareWhatsappUrl(message: string) { return `https://wa.me/?text=${encodeURIComponent(message)}`; }
export function nfcBytes(link: string) { return new TextEncoder().encode(link).length; }
export function sourceFrom(value: unknown, fallback: "qr" | "link" = "link"): "qr" | "nfc" | "link" {
  return value === "qr" || value === "nfc" ? value : fallback;
}
export function ago30Days() { return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); }
export function formatNumber(value: number) { return new Intl.NumberFormat("en").format(value); }

export async function copyText(value: string) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(value);
  const field = document.createElement("textarea");
  field.value = value;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("Please select and copy the link manually.");
}
