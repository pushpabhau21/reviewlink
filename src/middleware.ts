import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const protectedPage = (path === "/admin" || path.startsWith("/admin/")) && path !== "/admin/login";
  const protectedApi = path.startsWith("/api/admin/") || path === "/api/auth/logout";
  if (protectedPage || protectedApi) {
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      if (protectedApi) return NextResponse.json({ error: "Please sign in to continue." }, { status: 401, headers: { "Cache-Control": "no-store" } });
      const url = new URL("/admin/login", request.url);
      return NextResponse.redirect(url);
    }
  }
  const response = NextResponse.next();
  // The sandbox preview is embedded. Production prevents cross-origin framing everywhere.
  if (process.env.NODE_ENV === "production") response.headers.set("X-Frame-Options", "SAMEORIGIN");
  if (path.startsWith("/admin") || path.startsWith("/api/") || path.startsWith("/q/")) response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"] };
