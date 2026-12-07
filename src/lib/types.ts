import type { Category, LinkType, Theme } from "@prisma/client";

export interface PublicBusiness {
  name: string;
  slug: string;
  tagline: string;
  googleReviewUrl: string;
  instagramUrl: string | null;
  whatsappNumber: string | null;
  whatsappMessage: string;
  logoDataUrl: string | null;
  brandColor: string;
  accentColor: string;
  theme: Theme;
  customLinks?: PublicCustomLink[];
}

export interface PublicCustomLink {
  id: string;
  type: LinkType;
  label: string;
  url: string;
}

export interface BusinessData extends PublicBusiness {
  id: string;
  category: Category;
  placeId: string | null;
  isActive: boolean;
  customLinks: CustomLinkData[];
}

export interface CustomLinkData extends PublicCustomLink {
  sortOrder: number;
  isActive: boolean;
}

export interface BusinessSummary extends BusinessData {
  views: number;
  cardCount: number;
}

export interface BusinessStats {
  view: number;
  google: number;
  instagram: number;
  whatsapp: number;
  custom: number;
  sources: { qr: number; nfc: number; link: number };
}

export interface CardData {
  id: string;
  code: string;
  label: string | null;
  businessId: string | null;
  customUrl: string | null;
  isActive: boolean;
  scans: number;
}

export interface BusinessOption { id: string; name: string; slug: string; }
