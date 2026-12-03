"use client";

import type { CSSProperties } from "react";
import { LazyMotion, domAnimation, m, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Star } from "lucide-react";
import { GoogleIcon, InstagramIcon, WhatsappIcon } from "./social-icons";
import { CustomLinkIcon, linkSubtitle } from "@/lib/links";
import { BrandSymbol } from "./brand";
import type { PublicBusiness } from "@/lib/types";
import { instagramHandle, whatsappUrl } from "@/lib/utils";

type Source = "qr" | "nfc" | "link";
type Channel = "google" | "instagram" | "whatsapp" | "custom";

function track(slug: string, type: Channel, source: Source, linkId?: string) {
  const payload = JSON.stringify({ slug, type, source, ...(linkId ? { linkId } : {}) });
  try {
    if (navigator.sendBeacon?.("/api/events", new Blob([payload], { type: "application/json" }))) return;
  } catch { /* Fall back without ever blocking the anchor. */ }
  try { void fetch("/api/events", { method: "POST", body: payload, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {}); }
  catch { /* The destination is more important than analytics. */ }
}

export function PublicExperience({ business, source = "link", siteName = "ReviewLink", preview = false }: {
  business: PublicBusiness; source?: Source; siteName?: string; preview?: boolean;
}) {
  const reduced = useReducedMotion();
  const noMotion = reduced || preview;
  const channels: { type: Channel; title: string; subtitle: string; href: string; icon: typeof GoogleIcon }[] = [
    { type: "google", title: "Rate us on Google", subtitle: "It takes just 10 seconds", href: business.googleReviewUrl || "#", icon: GoogleIcon },
    ...(business.instagramUrl ? [{ type: "instagram" as const, title: "Follow on Instagram", subtitle: instagramHandle(business.instagramUrl), href: business.instagramUrl, icon: InstagramIcon }] : []),
    ...(business.whatsappNumber ? [{ type: "whatsapp" as const, title: "Chat on WhatsApp", subtitle: "We reply quickly", href: whatsappUrl(business.whatsappNumber, business.whatsappMessage), icon: WhatsappIcon }] : []),
  ];
  // Extra links keep their admin order; with none configured the page is unchanged.
  const customLinks = (business.customLinks ?? []).map((link, index) => ({ ...link, index }));
  const style = { "--brand": business.brandColor, "--accent": business.accentColor } as CSSProperties;
  const Container = preview ? "div" : "main";

  return <LazyMotion features={domAnimation} strict>
    <Container className={`public-stage ${preview ? "is-preview" : ""}`} style={style} data-theme={business.theme}>
      <div className="ambient-blob blob-one" aria-hidden="true"/><div className="ambient-blob blob-two" aria-hidden="true"/><div className="ambient-blob blob-three" aria-hidden="true"/>
      <div className="public-stack">
        <div className="floating-orb orb-lavender" aria-hidden="true"/><div className="floating-orb orb-mint" aria-hidden="true"/><div className="glass-orbit" aria-hidden="true"/>
        <div className="public-glass">
          <m.header className="public-header" initial={false} animate={noMotion ? { opacity: 1, y: 0 } : { opacity: [0, 1], y: [14, 0] }} transition={{ duration: 0.65, ease: "easeOut" }}>
            <div className="business-avatar" style={{ background: `linear-gradient(135deg, ${business.brandColor}, ${business.accentColor})` }}>
              {business.logoDataUrl ? <img src={business.logoDataUrl} alt={`${business.name} logo`} width={88} height={88}/> : <span>{(business.name || "B").charAt(0).toUpperCase()}</span>}
            </div>
            <h1>{business.name || "Your business name"}</h1>
            <p>{business.tagline || "Thanks for visiting us!"}</p>
          </m.header>
          <div className="social-links">
            {channels.map(({ type, title, subtitle, href, icon: Icon }, index) => <m.a
              key={type} className={`social-link social-${type}`} href={href}
              target="_blank" rel="noopener noreferrer" aria-label={`${title} (opens in a new tab)`}
              tabIndex={preview ? -1 : 0}
              onClick={(event) => { if (preview) event.preventDefault(); else track(business.slug, type, source); }}
              initial={false} animate={noMotion ? { opacity: 1, y: 0 } : { opacity: [0, 1], y: [20, 0] }}
              transition={{ type: "spring", stiffness: 230, damping: 24, delay: 0.12 + index * 0.08 }}
              whileHover={noMotion ? undefined : { y: -4 }} whileTap={noMotion ? undefined : { scale: 0.97 }}
            >
              <span className="social-icon"><Icon width={29} height={29}/></span>
              <span className="social-copy">
                {type === "google" && <span className="google-stars" aria-hidden="true">{[0, 1, 2, 3, 4].map((star) => <Star key={star} size={11} fill="currentColor" strokeWidth={0} style={{ animationDelay: `${0.6 + star * 0.13}s` }}/>)}</span>}
                <span className="social-title">{title}</span><span className="social-subtitle">{subtitle}</span>
              </span>
              <ArrowUpRight className="social-arrow" size={18} strokeWidth={1.8}/>
              {type === "google" && <span className="google-shimmer" aria-hidden="true"/>}
            </m.a>)}
            {customLinks.map((link) => <m.a
              key={link.id} className={`social-link social-extra social-${link.type}`} href={link.url}
              target="_blank" rel="noopener noreferrer" aria-label={`${link.label} (opens in a new tab)`}
              data-link-id={link.id}
              tabIndex={preview ? -1 : 0}
              onClick={(event) => { if (preview) event.preventDefault(); else track(business.slug, "custom", source, link.id); }}
              initial={false} animate={noMotion ? { opacity: 1, y: 0 } : { opacity: [0, 1], y: [20, 0] }}
              transition={{ type: "spring", stiffness: 230, damping: 24, delay: 0.12 + (3 + link.index) * 0.08 }}
              whileHover={noMotion ? undefined : { y: -4 }} whileTap={noMotion ? undefined : { scale: 0.97 }}
            >
              <span className="social-icon"><CustomLinkIcon type={link.type}/></span>
              <span className="social-copy"><span className="social-title">{link.label}</span><span className="social-subtitle">{linkSubtitle(link.url)}</span></span>
              <ArrowUpRight className="social-arrow" size={18} strokeWidth={1.8}/>
            </m.a>)}
          </div>
        </div>
        <footer className="public-footer"><BrandSymbol/><span>Powered by <strong>{siteName}</strong></span></footer>
      </div>
    </Container>
  </LazyMotion>;
}
