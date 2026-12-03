import { BookOpen, Globe, Linkedin, Mail, MapPin, Phone, Send, Twitter, UtensilsCrossed, Youtube, type LucideIcon } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import type { LinkType } from "@prisma/client";
import { FacebookIcon } from "@/components/social-icons";

export const LINK_TYPE_OPTIONS: { type: LinkType; name: string; label: string; subtitle: string }[] = [
  { type: "website", name: "Website", label: "Visit our website", subtitle: "Everything in one place" },
  { type: "facebook", name: "Facebook", label: "Find us on Facebook", subtitle: "News, photos and updates" },
  { type: "menu", name: "Menu", label: "See our menu", subtitle: "Today's favourites" },
  { type: "youtube", name: "YouTube", label: "Watch us on YouTube", subtitle: "A little look inside" },
  { type: "x", name: "X", label: "Follow us on X", subtitle: "Short updates, real time" },
  { type: "linkedin", name: "LinkedIn", label: "Connect on LinkedIn", subtitle: "Our professional side" },
  { type: "telegram", name: "Telegram", label: "Join us on Telegram", subtitle: "Updates in your pocket" },
  { type: "maps", name: "Maps", label: "Find us on the map", subtitle: "Directions in one tap" },
  { type: "call", name: "Call", label: "Call us", subtitle: "We're happy to help" },
  { type: "email", name: "Email", label: "Email us", subtitle: "We'll write back soon" },
  { type: "other", name: "Other", label: "Open our link", subtitle: "One more way to connect" },
];

export function linkTypeOption(type: LinkType) {
  return LINK_TYPE_OPTIONS.find((option) => option.type === type) ?? LINK_TYPE_OPTIONS[LINK_TYPE_OPTIONS.length - 1];
}

/** The readable part of a custom link, used as the button subtitle. */
export function linkSubtitle(url: string) {
  if (url.startsWith("tel:")) return url.slice(4);
  if (url.startsWith("mailto:")) return url.slice(7);
  try { return new URL(url).hostname.replace(/^www\./, ""); }
  catch { return url.replace(/^https?:\/\//, "").split("/")[0]; }
}

type AnyIcon = LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;
const ICONS: Record<LinkType, AnyIcon> = {
  website: Globe, facebook: FacebookIcon, menu: UtensilsCrossed, youtube: Youtube, x: Twitter, linkedin: Linkedin,
  telegram: Send, maps: MapPin, call: Phone, email: Mail, other: BookOpen,
};

export function CustomLinkIcon({ type, size = 29 }: { type: LinkType; size?: number }) {
  const Icon = ICONS[type] ?? BookOpen;
  return <Icon width={size} height={size}/>;
}
