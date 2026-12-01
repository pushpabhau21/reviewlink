import { NextResponse } from "next/server";
import { compare, hashSync } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { apiError, ApiError, guardOrigin, parseJson } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { cookieOptions, SESSION_COOKIE, signSession } from "@/lib/session";
import { hitLimit, ipHash, resetLimit } from "@/lib/rate-limit";

const dummyHash = hashSync(randomBytes(32).toString("hex"), 12);
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    guardOrigin(request);
    const key = `login:${ipHash(request)}`;
    if (!hitLimit(key, 5, 10 * 60 * 1000)) return NextResponse.json({ error: "A few too many attempts. Please try again in 10 minutes." }, { status: 429, headers: { "Retry-After": "600" } });
    const { email, password } = await parseJson(request, loginSchema, 4096);
    const owner = await db.adminUser.findUnique({ where: { email } });
    const valid = await compare(password, owner?.passwordHash || dummyHash);
    if (!owner || !valid) throw new ApiError(401, "That email and password do not match. Please try again.");
    resetLimit(key);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, await signSession(owner.id, owner.passwordHash), cookieOptions);
    return response;
  } catch (error) { return apiError(error); }
}
