import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { apiError, ApiError, guardAdmin, parseJson } from "@/lib/api";
import { cardListQuerySchema, generateCardsSchema } from "@/lib/validation";
import { ago30Days } from "@/lib/utils";

const alphabet = "23456789abcdefghjkmnpqrstuvwxyz";
const code = () => Array.from({ length: 7 }, () => alphabet[randomInt(alphabet.length)]).join("");

export async function GET(request: Request) {
  try {
    await guardAdmin(request);
    const { businessId } = cardListQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const cards = await db.card.findMany({ where: { businessId }, orderBy: { createdAt: "desc" }, include: { _count: { select: { events: { where: { type: "card_scan", createdAt: { gte: ago30Days() } } } } } } });
    return NextResponse.json({ cards: cards.map(({ _count, ...card }) => ({ ...card, scans: _count.events })) });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    await guardAdmin(request);
    const { quantity, labelPrefix } = await parseJson(request, generateCardsSchema, 4096);
    const created: Awaited<ReturnType<typeof db.card.create>>[] = [];
    for (let attempt = 0; attempt < 8 && created.length < quantity; attempt++) {
      const candidates = Array.from({ length: quantity - created.length }, (_, index) => ({ code: code(), label: labelPrefix ? `${labelPrefix} ${created.length + index + 1}` : null }));
      // Skip the astronomically unlikely collision; retry only the missing cards.
      const inserted = await db.card.createManyAndReturn({ data: candidates, skipDuplicates: true });
      created.push(...inserted);
    }
    if (created.length !== quantity) throw new ApiError(503, "Some codes could not be generated. Refresh the cards list before trying again.");
    return NextResponse.json({ cards: created.map((card) => ({ ...card, scans: 0 })) }, { status: 201 });
  } catch (error) { return apiError(error); }
}
