import "server-only";
import { createHmac } from "node:crypto";

type Bucket = { count: number; expires: number };
const globalLimiter = globalThis as unknown as { reviewlinkLimits?: Map<string, Bucket> };
const buckets = globalLimiter.reviewlinkLimits ?? new Map<string, Bucket>();
globalLimiter.reviewlinkLimits = buckets;

// Only a keyed hash is retained, in memory, with a bounded lifetime. Never log raw addresses.
export function ipHash(request: Request) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET is not configured.");
  const address = request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return createHmac("sha256", secret).update(address).digest("hex");
}

function prune() {
  if (buckets.size < 10_000) return;
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.expires <= now) buckets.delete(key);
  if (buckets.size >= 10_000) {
    const oldest = buckets.keys().next().value;
    if (oldest) buckets.delete(oldest);
  }
}

export function isLimited(key: string, max: number) {
  const bucket = buckets.get(key);
  if (!bucket) return false;
  if (bucket.expires <= Date.now()) { buckets.delete(key); return false; }
  return bucket.count >= max;
}

export function hitLimit(key: string, max: number, windowMs: number) {
  prune();
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.expires <= now) { buckets.set(key, { count: 1, expires: now + windowMs }); return true; }
  if (bucket.count >= max) return false;
  bucket.count += 1;
  return true;
}

export function resetLimit(key: string) { buckets.delete(key); }
