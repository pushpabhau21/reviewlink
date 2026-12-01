import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, ApiError, guardAdmin, parseJson, validateLogo } from "@/lib/api";
import { activeSchema, businessSchema, emptyQuerySchema, idSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    emptyQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const id = idSchema.parse((await context.params).id);
    const business = await db.business.findUnique({ where: { id } });
    if (!business) throw new ApiError(404, "This business could not be found.");
    return NextResponse.json({ business });
  } catch (error) { return apiError(error); }
}

export async function PUT(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    const id = idSchema.parse((await context.params).id);
    const data = await parseJson(request, businessSchema);
    validateLogo(data.logoDataUrl);
    const business = await db.business.update({ where: { id }, data });
    return NextResponse.json({ business });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    const id = idSchema.parse((await context.params).id);
    const data = await parseJson(request, activeSchema, 1024);
    const business = await db.business.update({ where: { id }, data });
    return NextResponse.json({ business });
  } catch (error) { return apiError(error); }
}

export async function DELETE(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    const id = idSchema.parse((await context.params).id);
    await db.business.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) { return apiError(error); }
}
