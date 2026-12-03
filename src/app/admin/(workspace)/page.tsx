import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireOwnerPage } from "@/lib/auth";
import { serverBaseUrl } from "@/lib/origin";
import { ago30Days } from "@/lib/utils";
import { BusinessList } from "@/components/business-list";

export const metadata: Metadata = { title: "Your workspace" };
export default async function DashboardPage() {
  await requireOwnerPage();
  const [businesses, totalViews, baseUrl] = await Promise.all([
    db.business.findMany({ orderBy: { createdAt: "asc" }, include: { _count: { select: { events: { where: { type: "view", createdAt: { gte: ago30Days() } } }, cards: true } }, customLinks: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, type: true, label: true, url: true, sortOrder: true, isActive: true } } } }),
    db.event.count({ where: { type: "view", createdAt: { gte: ago30Days() } } }),
    serverBaseUrl(),
  ]);
  return <BusinessList businesses={businesses.map(({ _count, ...business }) => ({ ...business, views: _count.events, cardCount: _count.cards }))} totalViews={totalViews} baseUrl={baseUrl}/>;
}
