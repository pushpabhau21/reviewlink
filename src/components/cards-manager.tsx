"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowDownToLine, ArrowRight, Check, ChevronDown, CreditCard, FileCode2, Info, Loader2, Nfc, Plus, QrCode, Search, Trash2, X } from "lucide-react";
import type { BusinessOption, CardData } from "@/lib/types";
import { api } from "@/lib/client-api";
import { generateCardsSchema } from "@/lib/validation";
import { copyText } from "@/lib/utils";
import { Button, ConfirmDialog, Field, NfcFit, Toggle, useToast } from "./ui";

type CardChange = Partial<Pick<CardData, "label" | "businessId" | "customUrl" | "isActive">>;

function BusinessPicker({ value, businesses, onChange, disabled, code }: { value: string | null; businesses: BusinessOption[]; onChange: (id: string | null) => void; disabled: boolean; code: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const chosen = businesses.find((business) => business.id === value);
  const filtered = businesses.filter((business) => `${business.name} ${business.slug}`.toLowerCase().includes(search.toLowerCase()));
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    function outside(event: MouseEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);
  function choose(id: string | null) { onChange(id); setOpen(false); setSearch(""); }
  function keys(event: KeyboardEvent) {
    if (event.key === "Escape") { setOpen(false); root.current?.querySelector<HTMLButtonElement>("button")?.focus(); }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const options = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') || []);
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      options[(index + 1) % options.length]?.focus();
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      const options = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') || []);
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      options[(index - 1 + options.length) % options.length]?.focus();
    }
  }
  return <div ref={root} className="relative min-w-0" onKeyDown={keys}><button type="button" className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border border-line bg-white px-2.5 text-left text-[10px] hover:border-violet-200 disabled:opacity-50" onClick={() => setOpen(!open)} disabled={disabled} aria-label={`Assigned business for ${code}`} aria-haspopup="listbox" aria-expanded={open}><span className="truncate">{chosen?.name || "Unassigned"}</span><ChevronDown size={12} className="text-muted"/></button>{open && <div className="absolute left-0 top-[calc(100%+6px)] z-50 w-[230px] max-w-[75vw] rounded-xl border border-violet-100 bg-white p-2 shadow-float"><div className="relative"><Search size={12} className="absolute left-2.5 top-3 text-muted"/><input ref={input} value={search} onChange={(e) => setSearch(e.target.value)} className="input !min-h-9 !rounded-lg !py-2 !pl-8 !text-[10px]" placeholder="Search businesses…" aria-label={`Search business for ${code}`} role="combobox" aria-expanded="true" aria-controls={`business-options-${code}`}/></div><div id={`business-options-${code}`} role="listbox" aria-label="Businesses" className="mt-1 max-h-48 overflow-y-auto"><button type="button" role="option" aria-selected={!value} onClick={() => choose(null)} className="flex min-h-10 w-full items-center justify-between rounded-lg px-2.5 text-left text-[11px] text-muted hover:bg-violet-50">Unassigned{!value && <Check size={12}/>}</button>{filtered.map((business) => <button key={business.id} type="button" role="option" aria-selected={value === business.id} onClick={() => choose(business.id)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[11px] hover:bg-violet-50"><span className="truncate">{business.name}</span>{value === business.id && <Check size={12} className="text-violet-500"/>}</button>)}{!filtered.length && <p className="px-2 py-4 text-[10px] text-muted">No businesses match that search.</p>}</div></div>}</div>;
}

function CardRow({ card, businesses, baseUrl, onUpdated, onDelete, assignTo }: { card: CardData; businesses: BusinessOption[]; baseUrl: string; onUpdated: (card: CardData) => void; onDelete: (card: CardData) => void; assignTo?: string }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [label, setLabel] = useState(card.label || "");
  const [url, setUrl] = useState(card.customUrl || "");
  useEffect(() => { setLabel(card.label || ""); setUrl(card.customUrl || ""); }, [card.label, card.customUrl]);
  const qr = `${baseUrl}/q/${card.code}?src=qr`;
  const nfc = `${baseUrl}/q/${card.code}?src=nfc`;
  async function patch(change: CardChange) {
    setSaving(true);
    try { const result = await api<{ card: CardData }>(`/api/admin/cards/${card.id}`, { method: "PATCH", body: JSON.stringify(change) }); onUpdated({ ...card, ...result.card }); toast("Card updated. The change is live."); return true; }
    catch (error) { toast(error instanceof Error ? error.message : "Please try again.", true); return false; }
    finally { setSaving(false); }
  }
  async function copy(value: string, type: string) { try { await copyText(value); toast(`${type} link copied. Ready for your card.`); } catch (error) { toast(error instanceof Error ? error.message : "Please copy the link manually.", true); } }
  return <tr data-testid={`card-${card.code}`}>
    <td className="card-code-cell"><div className="flex items-center gap-1.5"><span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-50 text-violet-500"><CreditCard size={12}/></span><span className="font-mono text-[12px] font-semibold tracking-[.5px] text-violet-800">{card.code}</span>{saving && <Loader2 size={11} className="animate-spin text-violet-500"/>}</div><input aria-label={`Label for ${card.code}`} placeholder="Add a label…" value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} onBlur={async () => { if (label.trim() !== (card.label || "") && !await patch({ label: label.trim() || null })) setLabel(card.label || ""); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setLabel(card.label || ""); e.currentTarget.blur(); } }} className="inline-input -ml-2 mt-1 !text-[10px]" disabled={saving}/><NfcFit link={nfc} compact/></td>
    <td className="card-business-cell"><span className="mobile-cell-label">Assigned business</span><BusinessPicker value={card.businessId} businesses={businesses} onChange={(businessId) => { void patch({ businessId }); }} disabled={saving} code={card.code}/>{!card.businessId && <span className="mt-2 inline-flex rounded-md bg-[#f7f2e9] px-1.5 py-1 text-[8px] text-[#a08a62]">Unassigned</span>}{assignTo && card.businessId !== assignTo && <button type="button" onClick={() => { void patch({ businessId: assignTo }); }} disabled={saving} className="mt-1.5 flex min-h-8 items-center gap-1 text-[10px] font-medium text-violet-600">Assign here<ArrowRight size={11}/></button>}</td>
    <td className="card-url-cell"><span className="mobile-cell-label">Custom URL override</span><input type="url" aria-label={`Custom URL for ${card.code}`} placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} onBlur={async () => { if (url.trim() !== (card.customUrl || "") && !await patch({ customUrl: url.trim() || null })) setUrl(card.customUrl || ""); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} maxLength={2048} disabled={saving} className="inline-input border-line bg-[#fdfcfe] !text-[10px]"/><span className="mt-2 block text-[8px] leading-4 text-[#ad9db8]">{card.customUrl ? "Takes priority over the business" : "Optional · https links only"}</span></td>
    <td className="card-active-cell"><span className="mobile-cell-label">Active</span><Toggle checked={card.isActive} onChange={(isActive) => { void patch({ isActive }); }} disabled={saving} label={`Active card ${card.code}`}/></td>
    <td className="card-scans-cell"><span className="mobile-cell-label">Scans · 30 days</span><p className="mt-2 font-display text-lg font-semibold text-[#5f506f]">{card.scans}</p></td>
    <td className="card-actions-cell"><span className="mobile-cell-label">Quick actions</span><div className="flex items-center gap-0.5"><button type="button" className="icon-button !w-7" aria-label={`Copy QR link for ${card.code}`} title="Copy QR link" onClick={() => copy(qr, "QR")}><QrCode size={14}/></button><button type="button" className="icon-button !w-7" aria-label={`Copy NFC link for ${card.code}`} title="Copy NFC link" onClick={() => copy(nfc, "NFC")}><Nfc size={14}/></button><a className="icon-button !w-7" href={`/api/admin/qr/card/${card.id}?format=png&size=1024`} title="Download QR PNG" aria-label={`Download PNG for ${card.code}`}><ArrowDownToLine size={14}/></a><a className="icon-button !w-7" href={`/api/admin/qr/card/${card.id}?format=svg`} title="Download QR SVG" aria-label={`Download SVG for ${card.code}`}><FileCode2 size={14}/></a><button type="button" className="icon-button !w-7 hover:!bg-rose-50 hover:!text-rose-600" onClick={() => onDelete(card)} title="Delete card" aria-label={`Delete card ${card.code}`} disabled={saving}><Trash2 size={13}/></button></div></td>
  </tr>;
}

export function CardsManager({ initialCards, businesses, baseUrl, initialFilter, assignTo }: { initialCards: CardData[]; businesses: BusinessOption[]; baseUrl: string; initialFilter?: string; assignTo?: string }) {
  const toast = useToast();
  const [cards, setCards] = useState(initialCards);
  const [quantity, setQuantity] = useState("3");
  const [prefix, setPrefix] = useState("");
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(initialFilter || "all");
  const [deleting, setDeleting] = useState<CardData | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  useEffect(() => { setCards(initialCards); }, [initialCards]);
  const target = businesses.find((business) => business.id === assignTo);
  const filtered = cards.filter((card) => (filter === "all" || (filter === "unassigned" ? !card.businessId : card.businessId === filter)) && `${card.code} ${card.label || ""} ${businesses.find((business) => business.id === card.businessId)?.name || ""}`.toLowerCase().includes(query.toLowerCase()));
  async function generate(event: FormEvent) {
    event.preventDefault(); setError("");
    const parsed = generateCardsSchema.safeParse({ quantity: Number(quantity), labelPrefix: prefix });
    if (!parsed.success) { setError("Choose 1–200 cards and a label prefix of up to 60 characters."); return; }
    setGenerating(true);
    try { const result = await api<{ cards: CardData[] }>("/api/admin/cards", { method: "POST", body: JSON.stringify(parsed.data) }); setCards((old) => [...result.cards, ...old]); setFilter("all"); setQuery(""); toast(`${result.cards.length} fresh ${result.cards.length === 1 ? "card is" : "cards are"} ready to connect.`); }
    catch (error) { setError(error instanceof Error ? error.message : "Please try again."); }
    finally { setGenerating(false); }
  }
  async function remove() {
    if (!deleting) return;
    setDeleteLoading(true);
    try { await api(`/api/admin/cards/${deleting.id}`, { method: "DELETE" }); setCards((old) => old.filter((card) => card.id !== deleting.id)); setDeleting(null); toast("Card deleted."); }
    catch (error) { toast(error instanceof Error ? error.message : "Please try again.", true); }
    finally { setDeleteLoading(false); }
  }
  async function downloadZip() {
    setDownloading(true);
    try {
      const response = await fetch("/api/admin/cards/qr.zip");
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || "Couldn't download your QR codes."); }
      const objectUrl = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a"); anchor.href = objectUrl; anchor.download = "reviewlink-card-qr-codes.zip"; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      toast("Your QR codes are ready. Happy connecting!");
    } catch (error) { toast(error instanceof Error ? error.message : "Couldn't download the ZIP. Please try again.", true); }
    finally { setDownloading(false); }
  }
  return <div>
    <div className="mb-8 flex flex-wrap items-start justify-between gap-5"><div><p className="eyebrow mb-2.5 text-violet-500">Tiny cards. Endless possibilities.</p><h1 className="page-title">Made for the next connection.</h1><p className="mt-3 max-w-xl text-xs leading-6 text-muted">Print the QR or write the NFC link once. You can change where the card points at any time without reprinting.</p></div><Button type="button" variant="secondary" onClick={downloadZip} loading={downloading} disabled={!cards.length} className="mt-1 !text-[11px]"><ArrowDownToLine size={14}/>{downloading ? "Getting your QR codes…" : "Download all QR codes"}</Button></div>
    {target && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4"><div className="flex items-center gap-3"><CreditCard size={20} className="text-violet-500"/><div><p className="text-xs font-semibold text-violet-800">Assign a card to {target.name}</p><p className="mt-1 text-[10px] leading-5 text-violet-500">Choose “Assign here” on any card below, or generate a fresh one first.</p></div></div><Link href={`/admin/businesses/${target.id}`} className="icon-button" aria-label="Back to business"><X size={15}/></Link></div>}
    <section className="panel mb-8 overflow-hidden"><div className="grid lg:grid-cols-[1fr_1.6fr]"><div className="relative overflow-hidden border-b border-line bg-gradient-to-br from-[#f0eafa] to-[#f9f6fd] p-6 lg:border-b-0 lg:border-r"><span className="section-icon mb-4 !bg-white shadow-sm"><Nfc size={19}/></span><h2 className="font-display text-[23px] font-bold leading-tight tracking-[-.6px] text-[#62467e]">Print once.<br/>Connect again and again.</h2><p className="mt-3 max-w-[240px] text-[10px] leading-6 text-[#a28bb5]">A new destination. The same little card.<br/>That&apos;s the beauty of a dynamic link.</p><div aria-hidden="true" className="absolute -bottom-14 -right-10 h-44 w-44 rounded-full border border-white/80"/></div><form className="flex flex-col justify-center p-6" onSubmit={generate} noValidate><div className="mb-5 flex items-center gap-2"><h3 className="font-display text-[16px] font-bold">Generate cards</h3><span className="rounded-md bg-violet-50 px-2 py-1 text-[8px] text-violet-500">QR + NFC ready</span></div><div className="grid gap-4 sm:grid-cols-[100px_minmax(0,1fr)]"><Field id="card-quantity" label="How many?" hint="1–200 cards"><input id="card-quantity" type="number" min={1} max={200} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="input" required/></Field><Field id="card-prefix" label="Label prefix" optional hint="We'll add a number: Counter 1, Counter 2…"><input id="card-prefix" className="input" value={prefix} onChange={(e) => setPrefix(e.target.value)} maxLength={60} placeholder="e.g. Front counter"/></Field></div>{error && <p role="alert" className="field-error">{error}</p>}<Button type="submit" loading={generating} className="mt-5 self-start !text-[11px]"><Plus size={14}/>{generating ? "Making your cards…" : "Generate cards"}</Button></form></div></section>
    <section><div className="mb-5 flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-2.5"><h2 className="font-display text-[20px] font-bold tracking-[-.4px]">Your cards</h2><span className="rounded-md bg-[#eae4f4] px-2 py-1 text-[9px] font-semibold text-violet-600">{cards.length}</span></div><div className="flex w-full flex-wrap gap-2 sm:w-auto"><div className="relative min-w-0 flex-1 sm:w-44"><Search size={12} className="absolute left-3 top-3.5 text-muted"/><input aria-label="Search cards" className="input !min-h-10 !py-2.5 !pl-8 !text-[10px]" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a card…"/></div><select aria-label="Filter cards by assignment" className="input !min-h-10 !w-36 !py-2.5 !text-[10px]" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All cards</option><option value="unassigned">Unassigned</option>{businesses.map((business) => <option value={business.id} key={business.id}>{business.name}</option>)}</select></div></div>
    {cards.length === 0 ? <div className="panel flex flex-col items-center px-6 py-16 text-center"><span className="section-icon mb-5 !h-16 !w-16 !rounded-2xl"><CreditCard size={27} strokeWidth={1.4}/></span><h3 className="font-display text-xl font-bold">Your first tap starts here.</h3><p className="mt-3 max-w-md text-xs leading-6 text-muted">Generate a few cards above, connect them to a business, and let your next connection find you.</p></div> : filtered.length === 0 ? <div className="panel py-16 text-center"><Search size={27} className="mx-auto text-violet-300"/><h3 className="mt-4 font-display text-xl font-bold">No cards match just yet.</h3><button type="button" className="btn btn-ghost mt-3" onClick={() => { setFilter("all"); setQuery(""); }}>Show all cards</button></div> : <div className="panel cards-table-wrap"><table className="card-code-table"><thead><tr><th>Card &amp; label</th><th>Assigned business</th><th>Custom URL override</th><th>Active</th><th>Scans <span className="block pt-1 text-[8px] font-normal tracking-normal">30 days</span></th><th>Quick actions</th></tr></thead><tbody>{filtered.map((card) => <CardRow key={card.id} card={card} businesses={businesses} baseUrl={baseUrl} onUpdated={(updated) => setCards((old) => old.map((item) => item.id === updated.id ? updated : item))} onDelete={setDeleting} assignTo={assignTo}/>)}</tbody></table></div>}
    <p className="mt-5 flex items-start gap-2 text-[10px] leading-6 text-[#a191ad]"><Info size={12} className="mt-1.5 shrink-0"/>Changes save automatically. Your destination updates immediately — existing QR codes and NFC links stay the same.</p></section>
    <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={remove} loading={deleteLoading} destructive title="Delete this card?" description={`The link for ${deleting?.code || "this card"} will stop working permanently. Any printed QR code or written NFC card using it will become inactive. You cannot undo this.`} confirmLabel="Delete card"/>
  </div>;
}
