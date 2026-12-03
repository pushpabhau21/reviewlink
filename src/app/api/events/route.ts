import { after, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, parseJson } from "@/lib/api";
import { eventSchema } from "@/lib/validation";
import { hitLimit, ipHash } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    if (!hitLimit(`events:${ipHash(request)}`, 60, 60_000)) return new NextResponse(null, { status: 429, headers: { "Retry-After": "60" } });
    const { slug, type, source, linkId } = await parseJson(request, eventSchema, 1024);
    after(async () => {
      try {
        const business = await db.business.findUnique({ where: { slug }, select: { id: true, isActive: true, instagramUrl: true, whatsappNumber: true } });
        if (!business?.isActive || (type === "instagram" && !business.instagramUrl) || (type === "whatsapp" && !business.whatsappNumber)) return;
        // A custom click is recorded only for an active link that belongs to this business.
        if (type === "custom" && !(await db.customLink.findFirst({ where: { id: linkId, businessId: business.id, isActive: true }, select: { id: true } }))) return;
        await db.event.create({ data: { businessId: business.id, type, source, ...(type === "custom" ? { linkId } : {}) } });
      } catch { /* Analytics must never affect a customer's navigation. */ }
    });
    return new NextResponse(null, { status: 204 });
  } catch (error) { return apiError(error); }
}
