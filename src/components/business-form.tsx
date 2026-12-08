"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Check, CheckCircle2, ChevronDown, Eye, ExternalLink, ImagePlus, Link2, Loader2, LockKeyhole, Moon, Palette, Plus, Smartphone, Store, Sun, Trash2, Unlock, Upload } from "lucide-react";
import type { LinkType } from "@prisma/client";
import type { BusinessData, CustomLinkData, PublicBusiness } from "@/lib/types";
import { api, ClientError } from "@/lib/client-api";
import { prepareLogo } from "@/lib/logo";
import { businessSchema, customLinkSchema, slugSchema, telHref } from "@/lib/validation";
import { CustomLinkIcon, LINK_TYPE_OPTIONS, linkTypeOption } from "@/lib/links";
import { CATEGORIES, cn, DEFAULT_MESSAGE, instagramHandle, isHttpsUrl, normalizeInstagram, PALETTES, slugify, whatsappUrl } from "@/lib/utils";
import { Button, ConfirmDialog, Field, Toggle, useToast } from "./ui";
import { GoogleIcon, InstagramIcon, WhatsappIcon } from "./social-icons";
import { PublicExperience } from "./public-experience";
import { PublicStatus } from "./public-status";
import { SharePanel } from "./share-panel";

type Draft = Omit<BusinessData, "id" | "customLinks">;
type LinkRow = { key: string; id?: string; type: LinkType; label: string; url: string; isActive: boolean };
const MAX_LINKS = 10;
function newKey() { return `new-${Math.random().toString(36).slice(2, 10)}`; }
function rowsFrom(business?: BusinessData): LinkRow[] {
  return (business?.customLinks ?? []).map((link) => ({ key: link.id, id: link.id, type: link.type, label: link.label,url: link.type === "email" ? link.url.replace(/^mailto:/, "") : link.type === "call" ? link.url.replace(/^tel:/, "") : link.url, isActive: link.isActive: link.isActive }));
}
/** What the customer would actually tap, used by the live preview. */
function previewHref(row: LinkRow) {
  const value = row.url.trim();
  if (!value) return "#";
  if (row.type === "call") return telHref(value);
  if (row.type === "email") return value.includes("@") && !value.startsWith("mailto:") ? `mailto:${value}` : value;
  return isHttpsUrl(value) ? value : "#";
}
const COUNTRIES = [{ code: "91", name: "India" }, { code: "1", name: "US / Canada" }, { code: "44", name: "UK" }, { code: "61", name: "Australia" }, { code: "971", name: "UAE" }, { code: "65", name: "Singapore" }, { code: "49", name: "Germany" }, { code: "33", name: "France" }, { code: "64", name: "New Zealand" }, { code: "27", name: "South Africa" }, { code: "63", name: "Philippines" }];
function draftFrom(business?: BusinessData): Draft {
  return {
    name: business?.name || "", slug: business?.slug || "", category: business?.category || "cafe", tagline: business?.tagline || "",
    googleReviewUrl: business?.googleReviewUrl || "", placeId: business?.placeId || null, instagramUrl: business?.instagramUrl || null,
    whatsappNumber: business?.whatsappNumber || null, whatsappMessage: business?.whatsappMessage || DEFAULT_MESSAGE, logoDataUrl: business?.logoDataUrl || null,
    brandColor: business?.brandColor || "#6d5dfc", accentColor: business?.accentColor || "#8ce4c2", theme: business?.theme || "light", isActive: business?.isActive ?? true,
    
  };
}
function splitNumber(number?: string | null) {
  if (!number) return { code: "91", number: "" };
  const country = [...COUNTRIES].sort((a,b) => b.code.length - a.code.length).find((country) => number.startsWith(country.code));
  return { code: country?.code || "", number: country ? number.slice(country.code.length) : number };
}
function FormCard({ icon, number, title, description, children }: { icon: ReactNode; number: string; title: string; description: string; children: ReactNode }) {
  return <section className="panel overflow-hidden"><div className="flex items-center gap-3 border-b border-line px-5 py-5 sm:px-6"><span className="section-icon">{icon}</span><div><h2 className="font-display text-[17px] font-bold tracking-[-.3px]">{title}</h2><p className="mt-1 text-[10px] text-muted">{description}</p></div><span className="ml-auto font-display text-[11px] text-[#c9bfd4]">{number}</span></div><div className="space-y-5 p-5 sm:p-6">{children}</div></section>;
}

export function BusinessForm({ initial, baseUrl, siteName = "ReviewLink" }: { initial?: BusinessData; baseUrl: string; siteName?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<Draft>(() => draftFrom(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [slugUnlocked, setSlugUnlocked] = useState(!initial);
  const [confirmUnlock, setConfirmUnlock] = useState(false);
  const [availability, setAvailability] = useState<"idle" | "checking" | "available" | "taken" | "error">("idle");
  const [showPlaceId, setShowPlaceId] = useState(!!initial?.placeId);
  const [country, setCountry] = useState(() => splitNumber(initial?.whatsappNumber).code);
  const [nationalNumber, setNationalNumber] = useState(() => splitNumber(initial?.whatsappNumber).number);
  const [previewMobile, setPreviewMobile] = useState(false);
  const [links, setLinks] = useState<LinkRow[]>(() => rowsFrom(initial));
  const [addType, setAddType] = useState<LinkType>("website");
  const [linkErrors, setLinkErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<BusinessData | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const isEdit = !!initial;

  function setValue<K extends keyof Draft>(key: K, value: Draft[K]) {
    setValues((old) => ({ ...old, [key]: value }));
    setErrors((old) => ({ ...old, [key]: "", form: "" }));
  }
  function changeName(value: string) {
    setValues((old) => ({ ...old, name: value, ...(!slugTouched ? { slug: slugify(value) } : {}) }));
    setErrors((old) => ({ ...old, name: "", slug: "" }));
  }
  function validateField(key: keyof Draft) {
    const parsed = businessSchema.safeParse(values);
    const issue = !parsed.success ? parsed.error.issues.find((item) => item.path[0] === key) : null;
    setErrors((old) => ({ ...old, [key]: issue?.message || "" }));
  }
  function fieldProps(key: keyof Draft) {
    return { "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? `${key}-error` : undefined, onBlur: () => validateField(key) };
  }

  useEffect(() => {
    if (!slugSchema.safeParse(values.slug).success) { setAvailability("idle"); return; }
    if (initial?.slug === values.slug) { setAvailability("available"); return; }
    const controller = new AbortController();
    setAvailability("checking");
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ slug: values.slug, ...(initial ? { excludeId: initial.id } : {}) });
        const result = await api<{ available: boolean }>(`/api/admin/slugs?${query}`, { signal: controller.signal });
        if (!controller.signal.aborted) setAvailability(result.available ? "available" : "taken");
      } catch { if (!controller.signal.aborted) setAvailability("error"); }
    }, 400);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [values.slug, initial]);

  function addLink() {
    if (links.length >= MAX_LINKS) return;
    const option = linkTypeOption(addType);
    setLinks((old) => [...old, { key: newKey(), type: addType, label: option.label, url: "", isActive: true }]);
    setLinkErrors({});
  }
  function updateLink(key: string, changes: Partial<Omit<LinkRow, "key">>) {
    setLinks((old) => old.map((row) => row.key === key ? { ...row, ...changes } : row));
    setLinkErrors((old) => ({ ...old, [key]: "" }));
  }
  function validateLink(key: string) {
    const row = links.find((item) => item.key === key);
    if (!row) return;
    const result = customLinkSchema.safeParse({ type: row.type, label: row.label, url: row.url, isActive: row.isActive });
    setLinkErrors((old) => ({ ...old, [key]: result.success ? "" : result.error.issues[0]?.message || "Check this link." }));
  }
  function moveLink(index: number, direction: -1 | 1) {
    setLinks((old) => {
      const next = [...old];
      const target = index + direction;
      if (target < 0 || target >= next.length) return old;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  async function saveLinks(businessId: string) {
    const parsed = links.map((row) => ({ row, result: customLinkSchema.safeParse({ type: row.type, label: row.label, url: row.url, isActive: row.isActive }) }));
    const issues = Object.fromEntries(parsed.filter(({ result }) => !result.success).map(({ row, result }) => [row.key, !result.success ? result.error.issues[0]?.message || "Check this link." : ""]));
    if (Object.keys(issues).length) { setLinkErrors(issues); throw new ClientError("Please fix your extra links before saving."); }
    const response = await api<{ links: CustomLinkData[] }>(`/api/admin/businesses/${businessId}/links`, {
      method: "PUT",
      body: JSON.stringify({ links: parsed.map(({ row, result }) => ({ ...(result.success ? result.data : {}), ...(row.id ? { id: row.id } : {}) })) }),
    });
    setLinks(response.links.map((link) => ({ key: link.id, id: link.id, type: link.type, label: link.label, url: link.type === "email" ? link.url.replace(/^mailto:/, "") : link.type === "call" ? link.url.replace(/^tel:/, "") : link.url, isActive: link.isActive: link.isActive })));
    return response.links;
  }

  function updatePhone(code: string, number: string) {
    const digits = number.replace(/\D/g, "");
    setCountry(code); setNationalNumber(digits); setValue("whatsappNumber", digits ? `${code}${digits}` : null);
  }
  async function uploadLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try { const data = await prepareLogo(file); setValue("logoDataUrl", data); toast("Looking good! Your logo is ready."); }
    catch (error) { setErrors((old) => ({ ...old, logoDataUrl: error instanceof Error ? error.message : "Couldn't upload this logo." })); }
    finally { setUploading(false); if (upload.current) upload.current.value = ""; }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    const result = businessSchema.safeParse(values);
    if (!result.success) {
      const fields: Record<string, string> = {};
      for (const issue of result.error.issues) { const key = String(issue.path[0]); if (!fields[key]) fields[key] = issue.message; }
      setErrors(fields); setPreviewMobile(false);
      setTimeout(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    if (availability === "taken") { setErrors({ slug: "This link is already in use. Choose another." }); return; }
    const checked = links.map((row) => ({ key: row.key, result: customLinkSchema.safeParse({ type: row.type, label: row.label, url: row.url, isActive: row.isActive }) }));
    const linkIssues = Object.fromEntries(checked.flatMap(({ key, result }) => result.success ? [] : [[key, result.error.issues[0]?.message || "Check this link."]]));
    if (Object.keys(linkIssues).length) { setLinkErrors(linkIssues); setErrors({ form: "Please fix your extra links before saving." }); return; }
    setSaving(true); setErrors({}); setLinkErrors({});
    try {
      const { business } = await api<{ business: BusinessData }>(initial ? `/api/admin/businesses/${initial.id}` : "/api/admin/businesses", { method: initial ? "PUT" : "POST", body: JSON.stringify(result.data) });
      const savedLinks = await saveLinks(business.id);
      setValues(draftFrom({ ...business, customLinks: savedLinks }));
      if (!initial) { setCreated(business); window.scrollTo({ top: 0, behavior: "smooth" }); }
      else router.refresh();
      toast(initial ? "Your changes are live. Looking good!" : "Your business is live. Let's share it!");
    } catch (error) {
      if (error instanceof ClientError) { const fields = Object.fromEntries(Object.entries(error.fields).map(([key, messages]) => [key, messages[0]])); setErrors({ ...fields, form: error.message }); }
      else setErrors({ form: "Something went wrong. Please try again." });
    } finally { setSaving(false); }
  }

  const googleLink = values.googleReviewUrl || (values.placeId ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(values.placeId)}` : "");
  const normalizedInstagram = normalizeInstagram(values.instagramUrl || "");
  const previewBusiness: PublicBusiness = { ...values, name: values.name || "Your business", googleReviewUrl: googleLink, instagramUrl: normalizedInstagram, whatsappNumber: values.whatsappNumber,
    customLinks: links.filter((row) => row.isActive && row.url.trim()).map((row, index) => ({ id: row.key, type: row.type, label: row.label || linkTypeOption(row.type).label, url: previewHref(row), sortOrder: index })) };

  if (created) return <div className="mx-auto max-w-[1040px]"><div className="mb-8 text-center"><span className="mx-auto mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-[25px] border-[5px] border-white bg-[#e7f4eb] text-[#62a17a] shadow-[0_5px_18px_#75a68a25]"><Check size={32} strokeWidth={1.8}/></span><p className="eyebrow mb-3 text-[#83a18c]">Hello, new connections</p><h1 className="page-title">Your business is live</h1><p className="mx-auto mt-3 max-w-md text-xs leading-6 text-muted">{created.name} has a new little home. Share your link, print your QR, or give your NFC card something to say.</p></div><SharePanel business={created} baseUrl={baseUrl}/><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href={`/admin/businesses/${created.id}`} className="btn btn-primary">Manage your business<ArrowRight size={15}/></Link><Link href="/admin" className="btn btn-secondary">Back to businesses</Link></div></div>;

  return <div>
    {!isEdit && <div className="mb-8"><Link href="/admin" className="mb-5 inline-flex min-h-6 items-center gap-1.5 text-[10px] text-muted hover:text-violet-700"><ArrowLeft size={12}/>Back to businesses</Link><div className="flex items-end justify-between gap-3"><div><p className="eyebrow mb-2 text-violet-500">Make a little connection</p><h1 className="page-title">Add a business</h1><p className="mt-2 text-xs leading-6 text-muted">A few details. Three little links. One beautiful page.</p></div><span className="hidden items-center gap-1.5 pb-1 text-[10px] text-muted sm:flex"><LockKeyhole size={12}/>Just for your workspace</span></div></div>}
    {isEdit && <div id="edit-business" className="mb-5 scroll-mt-24"><h2 className="font-display text-[23px] font-bold tracking-[-.6px]">Make it yours.</h2><p className="mt-1.5 text-xs text-muted">Every little detail, just how you like it.</p></div>}
    <div className="mb-5 flex rounded-xl border border-line bg-white p-1 lg:hidden"><button type="button" onClick={() => setPreviewMobile(false)} className={cn("flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-medium", !previewMobile ? "bg-violet-50 text-violet-700" : "text-muted")}><Store size={14}/>Details</button><button type="button" onClick={() => setPreviewMobile(true)} className={cn("flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-medium", previewMobile ? "bg-violet-50 text-violet-700" : "text-muted")}><Eye size={14}/>Preview</button></div>
    <div className="form-layout">
      <form ref={formRef} onSubmit={save} noValidate className={cn("min-w-0 space-y-5", previewMobile && "hidden lg:block")}>
        <FormCard icon={<Store size={18}/>} number="01" title="Business" description="Let's start with a little introduction.">
          <Field id="name" label="Business name" error={errors.name}><input id="name" className="input" value={values.name} onChange={(e) => changeName(e.target.value)} placeholder="e.g. Sunday Coffee" maxLength={80} autoComplete="organization" required {...fieldProps("name")}/></Field>
          <Field id="slug" label="Your page link" error={errors.slug} hint={<div className="space-y-1.5"><p className="flex items-start gap-1.5 break-all"><Link2 size={11} className="mt-1 shrink-0"/>{baseUrl}/r/{values.slug || "your-business"}</p>{availability === "checking" && <span className="flex items-center gap-1 text-[#9e8db0]"><Loader2 size={10} className="animate-spin"/>Checking your link…</span>}{availability === "available" && <span className="flex items-center gap-1 text-emerald-600"><CheckCircle2 size={11}/>This link is yours to use.</span>}{availability === "taken" && <span className="text-rose-600">This link is already in use. Choose another.</span>}{availability === "error" && <span>We&apos;ll check availability when you save.</span>}</div>}><div className="flex gap-2"><div className="relative min-w-0 flex-1"><span className="absolute left-3.5 top-3.5 text-[12px] text-[#a99bb6]">/r/</span><input id="slug" className="input pl-9" value={values.slug} onChange={(e) => { setSlugTouched(true); setValue("slug", e.target.value); }} disabled={!slugUnlocked} placeholder="your-business" maxLength={60} autoCapitalize="none" autoCorrect="off" spellCheck={false} required {...fieldProps("slug")}/>{!slugUnlocked && <LockKeyhole size={13} className="absolute right-3.5 top-4 text-muted"/>}</div>{!slugUnlocked && <Button type="button" variant="secondary" onClick={() => setConfirmUnlock(true)} className="!px-3 !text-[10px]"><Unlock size={12}/>Unlock</Button>}</div></Field>
          <Field id="category" label="Category" error={errors.category}><select id="category" className="input capitalize" value={values.category} onChange={(e) => setValue("category", e.target.value as Draft["category"])}>{CATEGORIES.map((category) => <option key={category} value={category}>{category.charAt(0).toUpperCase() + category.slice(1)}</option>)}</select></Field>
          <Field id="tagline" label="Tagline" optional error={errors.tagline}><textarea id="tagline" rows={2} className="input resize-y" value={values.tagline} onChange={(e) => setValue("tagline", e.target.value)} placeholder="Good coffee, good company." maxLength={120} {...fieldProps("tagline")}/><p className="mt-1.5 text-right text-[9px] text-muted">{values.tagline.length}/120</p></Field>
        </FormCard>
        <FormCard icon={<Link2 size={18}/>} number="02" title="Links" description="Bring your favorite ways to connect together.">
          <div><div className="mb-3 flex items-center gap-2"><GoogleIcon width={15} height={15}/><h3 className="text-[12px] font-semibold">A little feedback goes a long way.</h3></div><Field id="googleReviewUrl" label="Google review link" error={errors.googleReviewUrl} hint="Google Maps → your business profile → Ask for reviews → copy the link."><div className="flex gap-2"><input id="googleReviewUrl" type="url" value={values.googleReviewUrl} onChange={(e) => setValue("googleReviewUrl", e.target.value)} className="input min-w-0 flex-1" placeholder="https://g.page/r/…/review" {...fieldProps("googleReviewUrl")}/><a href={isHttpsUrl(googleLink) ? googleLink : undefined} target="_blank" rel="noopener noreferrer" className={cn("btn btn-secondary shrink-0 !px-3 !text-[10px]", !isHttpsUrl(googleLink) && "pointer-events-none opacity-40")} aria-disabled={!isHttpsUrl(googleLink)}><ExternalLink size={12}/><span className="hidden sm:inline">Test link</span><span className="sr-only sm:hidden">Test link</span></a></div></Field><button type="button" className="mt-2 inline-flex min-h-8 items-center gap-1 text-[10px] font-medium text-violet-600" onClick={() => setShowPlaceId(!showPlaceId)} aria-expanded={showPlaceId}>Or paste your Google Place ID<ChevronDown size={12} className={showPlaceId ? "rotate-180" : ""}/></button>{showPlaceId && <div className="mt-2 rounded-xl border border-violet-100 bg-violet-50/50 p-3"><Field id="placeId" label="Google Place ID" error={errors.placeId} hint="Leave the review link empty and we'll build it from your Place ID."><input id="placeId" className="input" value={values.placeId || ""} onChange={(e) => setValue("placeId", e.target.value || null)} placeholder="ChIJ…" {...fieldProps("placeId")}/></Field></div>}</div>
          <div className="border-t border-line pt-5"><div className="mb-3 flex items-center gap-2 text-[#bf4a8b]"><InstagramIcon width={16} height={16}/><h3 className="text-[12px] font-semibold text-ink">Stay in their feed.</h3></div><Field id="instagramUrl" label="Instagram" optional error={errors.instagramUrl} hint={normalizedInstagram ? <span className="flex items-center gap-1 text-violet-600"><Check size={11}/>{instagramHandle(normalizedInstagram)} · Your profile is ready</span> : "An @handle, a username, or a full Instagram profile link."}><input id="instagramUrl" className="input" value={values.instagramUrl || ""} onChange={(e) => setValue("instagramUrl", e.target.value || null)} placeholder="@yourbusiness" {...fieldProps("instagramUrl")}/></Field></div>
          <div className="border-t border-line pt-5"><div className="mb-3 flex items-center gap-2 text-[#4ba572]"><WhatsappIcon width={15} height={15}/><h3 className="text-[12px] font-semibold text-ink">Make the next hello easy.</h3></div><div className="grid grid-cols-[125px_minmax(0,1fr)] gap-3"><Field id="country-code" label="Country code"><select id="country-code" className="input !px-2.5 !text-[11px]" value={COUNTRIES.some((c) => c.code === country) ? country : "other"} onChange={(e) => updatePhone(e.target.value === "other" ? "" : e.target.value, nationalNumber)}>{COUNTRIES.map((item) => <option key={item.code} value={item.code}>+{item.code} {item.name}</option>)}<option value="other">Other code</option></select></Field><Field id="whatsappNumber" label="WhatsApp number" optional error={errors.whatsappNumber}><input id="whatsappNumber" className="input" type="tel" inputMode="numeric" value={nationalNumber} onChange={(e) => updatePhone(country, e.target.value)} placeholder="98765 43210" maxLength={18} {...fieldProps("whatsappNumber")}/></Field></div>{!COUNTRIES.some((item) => item.code === country) && <Field id="custom-country" label="Country calling code" className="mt-3" hint="Digits only, for example 81 for Japan."><input id="custom-country" className="input" inputMode="numeric" value={country} maxLength={3} onChange={(e) => updatePhone(e.target.value.replace(/\D/g, ""), nationalNumber)} placeholder="81"/></Field>}<p className="field-hint">Enter the local number without the country code or a leading zero.</p><div className="mt-4"><Field id="whatsappMessage" label="Pre-filled message" optional error={errors.whatsappMessage}><textarea id="whatsappMessage" rows={2} className="input resize-y" value={values.whatsappMessage} onChange={(e) => setValue("whatsappMessage", e.target.value)} maxLength={1000} {...fieldProps("whatsappMessage")}/></Field></div>{values.whatsappNumber && <a href={whatsappUrl(values.whatsappNumber, values.whatsappMessage || DEFAULT_MESSAGE)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-[10px] font-medium text-[#539d6c]">Test WhatsApp<ArrowUpRight size={12}/></a>}</div>
        </FormCard>
        <FormCard icon={<Plus size={18}/>} number="03" title="More links" description="Add the places your customers already look for.">
          <div className="flex flex-wrap items-end gap-3">
            <Field id="addLinkType" label="Link type" className="min-w-[150px] flex-1">
              <select id="addLinkType" className="input capitalize" value={addType} onChange={(event) => setAddType(event.target.value as LinkType)}>
                {LINK_TYPE_OPTIONS.map((option) => <option key={option.type} value={option.type}>{option.name}</option>)}
              </select>
            </Field>
            <Button type="button" variant="secondary" onClick={addLink} disabled={links.length >= MAX_LINKS} className="!text-[11px]"><Plus size={14}/>Add link</Button>
          </div>
          <p className="field-hint">{links.length}/{MAX_LINKS} extra links. {links.length >= MAX_LINKS ? "That's the most one page can hold." : "Website, socials, menu, directions, a phone call or an email."}</p>
          {links.length > 0 && <ul className="space-y-3" aria-label="Extra links">
            {links.map((row, index) => {
              const option = linkTypeOption(row.type);
              const error = linkErrors[row.key];
              return <li key={row.key} data-testid={`custom-link-${index}`} className={cn("rounded-xl border p-3.5", error ? "border-rose-200 bg-rose-50/40" : "border-line bg-[#fcfbfe]")}>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-violet-600"><CustomLinkIcon type={row.type} size={17}/></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold">{option.name}</p><p className="text-[9px] text-muted">{row.isActive ? "Shown on your page" : "Hidden from your page"}</p></div>
                  <button type="button" className="icon-button !h-9 !w-9" aria-label={`Move ${option.name} up`} disabled={index === 0} onClick={() => moveLink(index, -1)}><ArrowUp size={14}/></button>
                  <button type="button" className="icon-button !h-9 !w-9" aria-label={`Move ${option.name} down`} disabled={index === links.length - 1} onClick={() => moveLink(index, 1)}><ArrowDown size={14}/></button>
                  <Toggle checked={row.isActive} onChange={(value) => updateLink(row.key, { isActive: value })} label={`${option.name} link is on`}/>
                  <button type="button" className="icon-button !h-9 !w-9 text-rose-400" aria-label={`Delete ${option.name} link`} onClick={() => setLinks((old) => old.filter((item) => item.key !== row.key))}><Trash2 size={14}/></button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field id={`link-label-${index}`} label="Label">
                    <input id={`link-label-${index}`} className="input" value={row.label} maxLength={40} onChange={(event) => updateLink(row.key, { label: event.target.value })} onBlur={() => validateLink(row.key)} placeholder={option.label} aria-invalid={!!error} aria-describedby={error ? `link-error-${index}` : undefined}/>
                  </Field>
                  <Field id={`link-url-${index}`} label={row.type === "call" ? "Phone number" : row.type === "email" ? "Email address" : "Destination"}>
                    <input id={`link-url-${index}`} className="input" value={row.url} maxLength={500} inputMode={row.type === "call" ? "tel" : row.type === "email" ? "email" : "url"}
                      placeholder={row.type === "call" ? "+91 98765 43210" : row.type === "email" ? "hello@yourbusiness.com" : "https://…"}
                      onChange={(event) => updateLink(row.key, { url: event.target.value })} onBlur={() => validateLink(row.key)} aria-invalid={!!error} aria-describedby={error ? `link-error-${index}` : undefined}/>
                  </Field>
                </div>
                {error ? <p id={`link-error-${index}`} role="alert" className="field-error">{error}</p> : <p className="field-hint">{row.type === "call" ? "We'll dial this number for you." : row.type === "email" ? "Opens your customer's email app." : "Must start with https://."}</p>}
              </li>;
            })}
          </ul>}
        </FormCard>
        <FormCard icon={<Palette size={18}/>} number="04" title="Look and feel" description="A little personality makes all the difference.">
          <div><p className="field-label">Business logo <span className="ml-1 text-[10px] font-normal text-muted">Optional</span></p><div className="flex items-center gap-4 rounded-xl border border-dashed border-[#ddd2eb] bg-[#fcfbfe] p-3.5"><span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-white text-violet-300">{values.logoDataUrl ? <img src={values.logoDataUrl} alt="Logo preview" width={64} height={64} className="h-full w-full object-cover"/> : <ImagePlus size={25} strokeWidth={1.4}/>}</span><div className="min-w-0"><input ref={upload} id="logo-upload" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadLogo} aria-label="Upload business logo"/><div className="flex flex-wrap items-center gap-2"><Button variant="secondary" type="button" onClick={() => upload.current?.click()} loading={uploading} className="!min-h-8 !rounded-lg !px-3 !py-1.5 !text-[10px]"><Upload size={12}/>{values.logoDataUrl ? "Change logo" : "Upload logo"}</Button>{values.logoDataUrl && <button type="button" className="icon-button !h-9 !w-9 text-rose-400" onClick={() => setValue("logoDataUrl", null)} aria-label="Remove logo"><Trash2 size={13}/></button>}</div><p className="mt-2 text-[9px] leading-5 text-muted">PNG, JPG or WEBP · Up to 2 MB<br/>We&apos;ll crop and optimize it for you.</p></div></div>{errors.logoDataUrl && <p role="alert" className="field-error">{errors.logoDataUrl}</p>}</div>
          <div><p className="field-label">A palette to start with</p><div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{PALETTES.map((palette) => <button type="button" key={palette.name} className={cn("palette-choice", values.brandColor === palette.brand && values.accentColor === palette.accent && "selected")} onClick={() => { setValue("brandColor", palette.brand); setValue("accentColor", palette.accent); }} title={palette.name} aria-label={`Use ${palette.name} palette`} aria-pressed={values.brandColor === palette.brand && values.accentColor === palette.accent}><span className="flex h-full w-full items-center justify-center rounded-lg" style={{ background: `linear-gradient(135deg,${palette.brand},${palette.accent})` }}>{values.brandColor === palette.brand && values.accentColor === palette.accent && <Check size={14} className="text-white drop-shadow"/>}</span></button>)}</div></div>
          <div className="grid grid-cols-2 gap-4"><Field id="brandColor" label="Brand color" error={errors.brandColor}><div className="flex items-center gap-2 rounded-xl border border-line p-1.5"><input id="brandColor" type="color" value={values.brandColor} onChange={(e) => setValue("brandColor", e.target.value)} className="color-input"/><span className="font-mono text-[10px] text-muted">{values.brandColor}</span></div></Field><Field id="accentColor" label="Accent color" error={errors.accentColor}><div className="flex items-center gap-2 rounded-xl border border-line p-1.5"><input id="accentColor" type="color" value={values.accentColor} onChange={(e) => setValue("accentColor", e.target.value)} className="color-input"/><span className="font-mono text-[10px] text-muted">{values.accentColor}</span></div></Field></div>
          <div><p className="field-label">Page theme</p><div className="grid grid-cols-2 gap-3">{([{ theme: "light", label: "Light & airy", icon: Sun }, { theme: "dark", label: "After hours", icon: Moon }] as const).map(({ theme, label, icon: Icon }) => <button key={theme} type="button" aria-label={`${theme} theme`} aria-pressed={values.theme === theme} className={cn("flex min-h-12 items-center gap-2 rounded-xl border px-3.5 text-[11px] transition", values.theme === theme ? "border-violet-300 bg-violet-50 text-violet-700" : "border-line bg-white text-muted")} onClick={() => setValue("theme", theme)}><Icon size={15}/>{label}{values.theme === theme && <Check size={12} className="ml-auto"/>}</button>)}</div></div>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4"><div><p className="text-[12px] font-semibold">Active &amp; ready to connect</p><p className="mt-1.5 text-[10px] leading-5 text-muted">Turn off to temporarily pause your public page.</p></div><Toggle checked={values.isActive} onChange={(value) => setValue("isActive", value)} label="Business is active"/></div>
        </FormCard>
        {errors.form && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-xs leading-6 text-rose-700">{errors.form}</p>}
        <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white bg-[#f8f7fbe8] py-3 backdrop-blur-lg lg:bottom-3"><p className="flex items-center gap-1.5 text-[10px] text-muted"><CheckCircle2 size={12}/>{isEdit ? "Your changes go live instantly." : "Ready when you are."}</p><Button type="submit" loading={saving} disabled={uploading || availability === "taken"}>{saving ? "Saving your business…" : isEdit ? "Save changes" : "Create business"}{!saving && <ArrowRight size={14}/>}</Button></div>
      </form>
      <aside className={cn("form-preview", !previewMobile && "hidden lg:block")} aria-label="Live public page preview"><div className="mb-5 flex items-center justify-between px-3"><span className="flex items-center gap-1.5 text-[11px] font-semibold"><Smartphone size={14} className="text-violet-500"/>A little sneak peek</span><span className="flex items-center gap-1.5 rounded-full border border-[#e4ece6] bg-[#f1f6f2] px-2 py-1 text-[8px] font-medium text-[#779580]"><span className="h-1 w-1 rounded-full bg-[#85ad91]"/>Live preview</span></div><div className="phone-frame"><div className="phone-notch" aria-hidden="true"/><div className="phone-screen">{values.isActive ? <PublicExperience business={previewBusiness} siteName={siteName} preview/> : <PublicStatus title="We'll be back soon" description={`${values.name || "Your business"} is taking a little pause. Please check back soon.`} siteName={siteName} paused preview/>}</div><div className="phone-home" aria-hidden="true"/></div><p className="mx-auto mt-5 max-w-[250px] text-center text-[10px] leading-6 text-[#a092ac]">This is what your customers will see.<br/>Small screen. A lovely first impression.</p>{previewMobile && <Button type="button" variant="secondary" className="mx-auto mt-5 flex" onClick={() => setPreviewMobile(false)}><ArrowLeft size={13}/>Back to details</Button>}</aside>
    </div>
    <ConfirmDialog open={confirmUnlock} onClose={() => setConfirmUnlock(false)} onConfirm={() => { setSlugUnlocked(true); setSlugTouched(true); setConfirmUnlock(false); }} title="Change your public link?" description="Changing the link will break QR codes and NFC cards that are already printed or written." confirmLabel="Unlock link"/>
  </div>;
}
