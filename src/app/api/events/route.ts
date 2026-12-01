import { after, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, parseJson } from "@/lib/api";
import { eventSchema } from "@/lib/validation";
import { hitLimit, ipHash } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    if (!hitLimit(`events:${ipHash(request)}`, 60, 60_000)) return new NextResponse(null, { status: 429, headers: { "Retry-After": "60" } });
    const { slug, type, source } = await parseJson(request, eventSchema, 1024);
    after(async () => {
      try {
        const business = await db.business.findUnique({ where: { slug }, select: { id: true, isActive: true, instagramUrl: true, whatsappNumber: true } });
        if (!business?.isActive || (type === "instagram" && !business.instagramUrl) || (type === "whatsapp" && !business.whatsappNumber)) return;
        await db.event.create({ data: { businessId: business.id, type, source } });
      } catch { /* Analytics must never affect a customer's navigation. */ }
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) { return apiError(error); }
}
