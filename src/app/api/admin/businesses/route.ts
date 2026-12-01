import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, guardAdmin, parseJson, validateLogo } from "@/lib/api";
import { businessSchema, emptyQuerySchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    await guardAdmin(request);
    emptyQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const businesses = await db.business.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ businesses });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    await guardAdmin(request);
    const data = await parseJson(request, businessSchema);
    validateLogo(data.logoDataUrl);
    const business = await db.business.create({ data });
    return NextResponse.json({ business }, { status: 201 });
  } catch (error) { return apiError(error); }
}
