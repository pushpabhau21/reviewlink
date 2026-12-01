import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, ApiError, guardAdmin } from "@/lib/api";
import { qrParamsSchema, qrQuerySchema } from "@/lib/validation";
import { requestBaseUrl } from "@/lib/origin";
import { qrPng, qrSvg } from "@/lib/qr";

export const runtime = "nodejs";
export async function GET(request: Request, context: { params: Promise<{ kind: string; id: string }> }) {
  try {
    await guardAdmin(request);
    const { kind, id } = qrParamsSchema.parse(await context.params);
    const { format, size, download } = qrQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const base = requestBaseUrl(request);
    let link: string;
    let filename: string;
    if (kind === "business") {
      const business = await db.business.findUnique({ where: { id }, select: { slug: true } });
      if (!business) throw new ApiError(404, "This business could not be found.");
      link = `${base}/r/${business.slug}?src=qr`;
      filename = business.slug;
    } else {
      const card = await db.card.findUnique({ where: { id }, select: { code: true } });
      if (!card) throw new ApiError(404, "This card could not be found.");
      link = `${base}/q/${card.code}?src=qr`;
      filename = card.code;
    }
    const body = format === "svg" ? await qrSvg(link, size) : new Uint8Array(await qrPng(link, size));
    return new NextResponse(body, { headers: {
      "Content-Type": format === "svg" ? "image/svg+xml" : "image/png",
      "Content-Disposition": `${download === "1" ? "attachment" : "inline"}; filename="${filename}-qr.${format}"`,
      "Cache-Control": "no-store",
    } });
  } catch (error) { return apiError(error); }
}
