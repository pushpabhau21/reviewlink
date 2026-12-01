import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const SESSION_COOKIE = "reviewlink_session";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Set SESSION_SECRET to at least 32 characters.");
  return new TextEncoder().encode(secret);
}

export async function passwordVersion(hash: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(hash));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function signSession(id: string, passwordHash: string) {
  return new SignJWT({ pv: await passwordVersion(passwordHash) }).setProtectedHeader({ alg: "HS256" })
    .setSubject(id).setIssuer("reviewlink").setAudience("reviewlink-owner")
    .setIssuedAt().setExpirationTime("7d").sign(key());
}

export async function verifySession(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], issuer: "reviewlink", audience: "reviewlink-owner" });
    if (typeof payload.sub !== "string" || typeof payload.pv !== "string") return null;
    return { id: payload.sub, passwordVersion: payload.pv };
  } catch { return null; }
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
