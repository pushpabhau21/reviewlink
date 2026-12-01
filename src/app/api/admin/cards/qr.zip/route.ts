import { NextResponse } from "next/server";
import JSZip from "jszip";
import { db } from "@/lib/db";
import { apiError, ApiError, guardAdmin } from "@/lib/api";
import { emptyQuerySchema } from "@/lib/validation";
import { requestBaseUrl } from "@/lib/origin";
import { qrPng } from "@/lib/qr";

export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: Request) {
  try {
    await guardAdmin(request);
    emptyQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const cards = await db.card.findMany({ orderBy: { code: "asc" }, select: { code: true } });
    if (!cards.length) throw new ApiError(400, "Generate your first cards before downloading a ZIP.");
    const base = requestBaseUrl(request);
    const zip = new JSZip();
    for (const card of cards) zip.file(`${card.code}.png`, await qrPng(`${base}/q/${card.code}?src=qr`));
    const body = await zip.generateAsync({ type: "uint8array", compression: "STORE" });
    return new NextResponse(new Uint8Array(body), { headers: { "Content-Type": "application/zip", "Content-Disposition": "attachment; filename=\"reviewlink-card-qr-codes.zip\"", "Cache-Control": "no-store" } });
  } catch (error) { return apiError(error); }
}
