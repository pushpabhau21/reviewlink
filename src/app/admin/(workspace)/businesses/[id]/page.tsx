import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, CreditCard, ExternalLink, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireOwnerPage } from "@/lib/auth";
import { serverBaseUrl, siteName } from "@/lib/origin";
import { idSchema } from "@/lib/validation";
import { ago30Days } from "@/lib/utils";
import type { BusinessStats as Stats } from "@/lib/types";
import { BusinessStats } from "@/components/business-stats";
import { BusinessForm } from "@/components/business-form";
import { SharePanel } from "@/components/share-panel";
import { DeleteBusiness } from "@/components/delete-business";

export const metadata: Metadata = { title: "Your business" };
export default async function BusinessDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireOwnerPage();
  const parsed = idSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  const business = await db.business.findUnique({ where: { id: parsed.data }, include: { cards: { orderBy: { createdAt: "desc" } }, customLinks: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] } } });
  if (!business) notFound();
  const [baseUrl, events] = await Promise.all([serverBaseUrl(), db.event.groupBy({ by: ["type", "source"], where: { businessId: business.id, createdAt: { gte: ago30Days() } }, _count: { _all: true } })]);
  const stats: Stats = { view: 0, google: 0, instagram: 0, whatsapp: 0, custom: 0, sources: { qr: 0, nfc: 0, link: 0 } };
  for (const event of events) { if (event.type !== "card_scan") stats[event.type] += event._count._all; if (event.type === "view") stats.sources[event.source] += event._count._all; }
  const data = { id: business.id, name: business.name, slug: business.slug, category: business.category, tagline: business.tagline, googleReviewUrl: business.googleReviewUrl, placeId: business.placeId, instagramUrl: business.instagramUrl, whatsappNumber: business.whatsappNumber, whatsappMessage: business.whatsappMessage, logoDataUrl: business.logoDataUrl, brandColor: business.brandColor, accentColor: business.accentColor, theme: business.theme, isActive: business.isActive, customLinks: business.customLinks.map(({ id, type, label, url, sortOrder, isActive }) => ({ id, type, label, url, sortOrder, isActive })) };
  return <div><Link href="/admin" className="mb-5 inline-flex min-h-6 items-center gap-1.5 text-[10px] text-muted hover:text-violet-700"><ArrowLeft size={12}/>Back to businesses</Link><div className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><div className="flex flex-wrap items-center gap-3"><h1 className="page-title">{business.name}</h1><span className={`badge ${business.isActive ? "border-emerald-100 bg-emerald-50 text-emerald-700" : "border-line bg-white text-muted"}`}><span className={`h-1 w-1 rounded-full ${business.isActive ? "bg-emerald-500" : "bg-muted"}`}/>{business.isActive ? "Active" : "Paused"}</span></div><p className="mt-2 text-xs text-muted">Your little corner of the connected world.</p></div><a href={`${baseUrl}/r/${business.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary"><ExternalLink size={14}/>Open public page<ArrowUpRight size={12}/></a></div>
    <div className="space-y-8"><BusinessStats stats={stats}/><SharePanel business={data} baseUrl={baseUrl}/>
    <section className="panel p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="section-icon"><CreditCard size={18}/></span><div><h2 className="font-display text-[17px] font-bold">Connected cards</h2><p className="mt-1 text-[10px] text-muted">{business.cards.length ? `${business.cards.length} dynamic ${business.cards.length === 1 ? "card points" : "cards point"} to this business.` : "Give your business a tap-to-connect moment."}</p></div></div><Link href={`/admin/cards?assign=${business.id}`} className="btn btn-secondary !text-[10px]"><Plus size={13}/>Assign a card</Link></div>{business.cards.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{business.cards.map((card) => <Link key={card.id} href={`/admin/cards?business=${business.id}`} className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-[#fbf9fd] px-3 py-2 text-[10px]"><CreditCard size={12} className="text-violet-400"/><span className="font-mono font-semibold text-violet-700">{card.code}</span><span className="text-muted">{card.label || "Untitled card"}</span>{!card.isActive && <span className="text-[#ac92a3]">Paused</span>}</Link>)}</div>}<Link href={`/admin/cards?business=${business.id}`} className="mt-4 inline-flex min-h-7 items-center gap-1.5 text-[10px] font-medium text-violet-600">Manage cards<ArrowRight size={12}/></Link></section>
    <BusinessForm initial={data} baseUrl={baseUrl} siteName={siteName()}/></div><DeleteBusiness id={business.id} name={business.name}/></div>;
}
