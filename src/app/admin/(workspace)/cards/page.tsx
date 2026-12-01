import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireOwnerPage } from "@/lib/auth";
import { serverBaseUrl } from "@/lib/origin";
import { ago30Days } from "@/lib/utils";
import { idSchema } from "@/lib/validation";
import { CardsManager } from "@/components/cards-manager";

export const metadata: Metadata = { title: "Dynamic cards" };
export default async function CardsPage({ searchParams }: { searchParams: Promise<{ business?: string; assign?: string }> }) {
  await requireOwnerPage();
  const query = await searchParams;
  const filter = idSchema.safeParse(query.business);
  const assign = idSchema.safeParse(query.assign);
  const [cards, businesses, baseUrl] = await Promise.all([
    db.card.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { events: { where: { type: "card_scan", createdAt: { gte: ago30Days() } } } } } } }),
    db.business.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, slug: true } }),
    serverBaseUrl(),
  ]);
  return <CardsManager initialCards={cards.map((card) => ({ id: card.id, code: card.code, label: card.label, businessId: card.businessId, customUrl: card.customUrl, isActive: card.isActive, scans: card._count.events }))} businesses={businesses} baseUrl={baseUrl} initialFilter={filter.success ? filter.data : undefined} assignTo={assign.success ? assign.data : undefined}/>;
}
