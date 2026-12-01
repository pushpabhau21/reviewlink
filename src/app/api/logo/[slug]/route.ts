import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { slugSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const parsed = slugSchema.safeParse((await context.params).slug);
  if (!parsed.success) return new NextResponse(null, { status: 404 });
  const business = await db.business.findUnique({ where: { slug: parsed.data }, select: { logoDataUrl: true, isActive: true } });
  if (!business?.isActive || !business.logoDataUrl) return new NextResponse(null, { status: 404 });
  const match = business.logoDataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  if (!match) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(Buffer.from(match[2], "base64")), { headers: { "Content-Type": match[1], "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
