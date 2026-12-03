import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, ApiError, guardAdmin, parseJson } from "@/lib/api";
import { customLinkListSchema, idSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    const id = idSchema.parse((await context.params).id);
    const business = await db.business.findUnique({ where: { id }, select: { id: true } });
    if (!business) throw new ApiError(404, "This business could not be found.");
    const links = await db.customLink.findMany({ where: { businessId: id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    return NextResponse.json({ links });
  } catch (error) { return apiError(error); }
}

/**
 * Replaces the business's extra links with the submitted order.
 * The list is written in one transaction so a business never ends up half reordered.
 */
export async function PUT(request: Request, context: Context) {
  try {
    await guardAdmin(request);
    const id = idSchema.parse((await context.params).id);
    const { links: input } = await parseJson(request, customLinkListSchema, 20_000);
    const business = await db.business.findUnique({ where: { id }, select: { id: true } });
    if (!business) throw new ApiError(404, "This business could not be found.");
    const links = await db.$transaction(async (tx) => {
      const existing = await tx.customLink.findMany({ where: { businessId: id }, select: { id: true } });
      const keep = input.flatMap((link) => (link.id && existing.some((item) => item.id === link.id) ? [link.id] : []));
      await tx.customLink.deleteMany({ where: { businessId: id, id: { notIn: keep } } });
      for (const [sortOrder, link] of input.entries()) {
        const data = { type: link.type, label: link.label, url: link.url, isActive: link.isActive, sortOrder };
        if (link.id && keep.includes(link.id)) await tx.customLink.update({ where: { id: link.id }, data });
        else await tx.customLink.create({ data: { ...data, businessId: id } });
      }
      return tx.customLink.findMany({ where: { businessId: id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    });
    return NextResponse.json({ links });
  } catch (error) { return apiError(error); }
}
