import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, guardAdmin } from "@/lib/api";
import { slugQuerySchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    await guardAdmin(request);
    const { slug, excludeId } = slugQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const existing = await db.business.findUnique({ where: { slug }, select: { id: true } });
    return NextResponse.json({ available: !existing || existing.id === excludeId });
  } catch (error) { return apiError(error); }
}
