import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { db } from "@/lib/db";
import { serverBaseUrl, siteName } from "@/lib/origin";
import { sourceFrom } from "@/lib/utils";
import { PublicExperience } from "@/components/public-experience";
import { PublicStatus } from "@/components/public-status";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ src?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const business = await db.business.findUnique({ where: { slug } });
  if (!business) return { title: "Page not found · ReviewLink" };
  const title = `${business.name} · Leave us a review`;
  const description = business.tagline || `Loved your visit to ${business.name}? Leave a Google review and stay connected on Instagram and WhatsApp.`;
  const base = await serverBaseUrl();
  return {
    title: { absolute: title }, description,
    alternates: { canonical: `${base}/r/${business.slug}` },
    openGraph: { type: "website", title, description, url: `${base}/r/${business.slug}`, siteName: siteName(), ...(business.logoDataUrl ? { images: [{ url: `${base}/api/logo/${business.slug}`, width: 256, height: 256, alt: `${business.name} logo` }] } : {}) },
    robots: business.isActive ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function ReviewPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const business = await db.business.findUnique({ where: { slug }, include: { customLinks: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, type: true, label: true, url: true } } } });
  if (!business) notFound();
  if (!business.isActive) return <PublicStatus title="We'll be back soon" description={`${business.name} is taking a little pause. Please check back soon — we'd love to stay connected.`} siteName={siteName()} paused/>;
  const source = sourceFrom((await searchParams).src);
  after(async () => {
    try { await db.event.create({ data: { businessId: business.id, type: "view", source } }); }
    catch { /* A failed analytics write must not affect the public page. */ }
  });
  return <PublicExperience business={{ name: business.name, slug: business.slug, tagline: business.tagline, googleReviewUrl: business.googleReviewUrl, instagramUrl: business.instagramUrl, whatsappNumber: business.whatsappNumber, whatsappMessage: business.whatsappMessage, logoDataUrl: business.logoDataUrl, brandColor: business.brandColor, accentColor: business.accentColor, theme: business.theme, customLinks: business.customLinks }} source={source} siteName={siteName()}/>;
}
