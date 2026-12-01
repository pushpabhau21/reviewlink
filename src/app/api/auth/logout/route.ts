import { NextResponse } from "next/server";
import { apiError, guardAdmin } from "@/lib/api";
import { cookieOptions, SESSION_COOKIE } from "@/lib/session";

export async function POST(request: Request) {
  try {
    await guardAdmin(request);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
    return response;
  } catch (error) { return apiError(error); }
}
