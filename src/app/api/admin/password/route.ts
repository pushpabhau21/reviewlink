import { NextResponse } from "next/server";
import { compare, hash } from "bcryptjs";
import { db } from "@/lib/db";
import { apiError, ApiError, guardAdmin, parseJson } from "@/lib/api";
import { passwordSchema } from "@/lib/validation";
import { cookieOptions, SESSION_COOKIE, signSession } from "@/lib/session";
import { hitLimit, ipHash } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const owner = await guardAdmin(request);
    if (!hitLimit(`password:${ipHash(request)}`, 5, 10 * 60 * 1000)) throw new ApiError(429, "Please wait 10 minutes before trying again.");
    const input = await parseJson(request, passwordSchema, 4096);
    if (!await compare(input.currentPassword, owner.passwordHash)) throw new ApiError(400, "Your current password is not correct.");
    const passwordHash = await hash(input.newPassword, 12);
    await db.adminUser.update({ where: { id: owner.id }, data: { passwordHash } });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, await signSession(owner.id, passwordHash), cookieOptions);
    return response;
  } catch (error) { return apiError(error); }
}
