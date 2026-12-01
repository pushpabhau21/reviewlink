import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, ApiError, guardAdmin, parseJson } from "@/lib/api";
import { cardPatchSchema, idSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    const id = idSchema.parse((await context.params).id);
    const data = await parseJson(request, cardPatchSchema, 4096);
    if (data.businessId && !await db.business.findUnique({ where: { id: data.businessId }, select: { id: true } })) throw new ApiError(404, "Choose an existing business.");
    const card = await db.card.update({ where: { id }, data });
    return NextResponse.json({ card });
  } catch (error) { return apiError(error); }
}
export async function DELETE(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    const id = idSchema.parse((await context.params).id);
    await db.card.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) { return apiError(error); }
}
