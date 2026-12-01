import { after, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cardCodeSchema } from "@/lib/validation";
import { isHttpsUrl, sourceFrom } from "@/lib/utils";
import { requestBaseUrl, siteName } from "@/lib/origin";
import { hitLimit, ipHash } from "@/lib/rate-limit";
import { cardStatusHtml } from "@/lib/card-status";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function statusPage(inactive: boolean, unavailable = false) {
  return new NextResponse(cardStatusHtml(siteName(), inactive, unavailable), {
    status: unavailable ? 503 : inactive ? 404 : 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...(unavailable ? { "Retry-After": "30" } : {}) },
  });
}

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const parsed = cardCodeSchema.safeParse((await context.params).code);
    if (!parsed.success) return statusPage(true);
    const card = await db.card.findUnique({ where: { code: parsed.data }, include: { business: { select: { slug: true, isActive: true } } } });
    if (!card) return statusPage(true);
    const source = sourceFrom(new URL(request.url).searchParams.get("src"), "qr");
    if (hitLimit(`scan:${ipHash(request)}`, 90, 60_000)) after(async () => {
      try { await db.event.create({ data: { type: "card_scan", source, businessId: card.businessId, cardId: card.id } }); }
      catch { /* Redirects work even when analytics is unavailable. */ }
    });
    if (!card.isActive) return statusPage(true);
    let destination: string | null = null;
    if (card.customUrl && isHttpsUrl(card.customUrl)) destination = card.customUrl;
    else if (card.business?.isActive) destination = `${requestBaseUrl(request)}/r/${card.business.slug}?src=${source}`;
    if (!destination) return statusPage(false);
    const url = new URL(destination);
    if (!["http:", "https:"].includes(url.protocol)) return statusPage(true);
    const response = NextResponse.redirect(url, { status: 302 });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return statusPage(false, true);
  }
}
