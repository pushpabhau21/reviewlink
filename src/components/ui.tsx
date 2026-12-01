"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Check, CheckCircle2, Copy, Info, Loader2, Nfc, X } from "lucide-react";
import { cn, copyText, nfcBytes } from "@/lib/utils";

export function Button({ loading, children, className, variant = "primary", disabled, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return <button className={cn("btn", `btn-${variant}`, className)} disabled={disabled || loading} {...props}>{loading && <Loader2 size={16} className="animate-spin"/>}{children}</button>;
}
export function Field({ id, label, optional, hint, error, children, className }: { id: string; label: string; optional?: boolean; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  return <div className={className}><label htmlFor={id} className="field-label">{label}{optional && <span className="ml-1 text-[10px] font-normal text-muted">Optional</span>}</label>{children}{error ? <p id={`${id}-error`} className="field-error" role="alert">{error}</p> : hint ? <div className="field-hint">{hint}</div> : null}</div>;
}
export function Toggle({ checked, onChange, label, disabled = false }: { checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="toggle-control" onClick={() => onChange(!checked)} disabled={disabled}><span className="toggle-track"><span className="toggle-thumb"/></span></button>;
}

const ToastContext = createContext<(message: string, error?: boolean) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; error: boolean; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string, error = false) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, error, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return <ToastContext.Provider value={notify}>{children}<div className="pointer-events-none fixed bottom-20 left-1/2 z-[100] w-max max-w-[calc(100%-32px)] -translate-x-1/2 sm:bottom-7" aria-live="polite" aria-atomic="true">{toast && <div key={toast.id} className="toast-entry pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/20 bg-ink px-4 py-3 text-xs text-white shadow-float">{toast.error ? <Info size={18} className="text-rose-300"/> : <CheckCircle2 size={18} className="text-emerald-300"/>}<span>{toast.message}</span><button className="ml-2 flex h-7 w-7 items-center justify-center rounded-lg hover:bg-white/10" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={14}/></button></div>}</div></ToastContext.Provider>;
}
export function useToast() { return useContext(ToastContext); }

export function CopyButton({ value, label = "Copy link", iconOnly = false, className }: { value: string; label?: string; iconOnly?: boolean; className?: string }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  async function copy() {
    try {
      await copyText(value); setCopied(true); toast("Copied. Ready to share!");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch (error) { toast(error instanceof Error ? error.message : "Couldn't copy this link.", true); }
  }
  return <button type="button" className={cn(iconOnly ? "icon-button" : "btn btn-secondary", className)} aria-label={label} title={label} onClick={copy}>{copied ? <Check size={15} className="text-emerald-600"/> : <Copy size={15}/>}<span className={iconOnly ? "sr-only" : ""}>{copied ? "Copied!" : label}</span></button>;
}

export function NfcFit({ link, compact = false }: { link: string; compact?: boolean }) {
  const bytes = nfcBytes(link);
  const fits = bytes <= 137;
  return <div className={cn("flex flex-wrap items-center gap-2", compact ? "text-[9px]" : "text-[10px]")}><span className="text-muted">{bytes} bytes</span><span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium", fits ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800")}><Nfc size={11}/>{fits ? "Fits NTAG213" : "Use a shorter link"}</span>{!compact && <span className="text-muted">{fits ? "about 137 bytes available" : "Shorten the slug/domain, or use NTAG215 / NTAG216."}</span>}</div>;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = "Continue", destructive = false, loading = false }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; description: string; confirmLabel?: string; destructive?: boolean; loading?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => { if (open && !ref.current?.open) ref.current?.showModal(); else if (!open && ref.current?.open) ref.current?.close(); }, [open]);
  return <dialog ref={ref} className="dialog-box" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={(event) => { event.preventDefault(); if (!loading) onClose(); }} onClick={(event) => { if (event.target === event.currentTarget && !loading) onClose(); }}><span className={cn("mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl", destructive ? "bg-rose-50 text-rose-600" : "bg-violet-50 text-violet-600")}><Info size={23}/></span><h2 id={titleId} className="font-display text-xl font-bold tracking-tight">{title}</h2><p id={descriptionId} className="mt-3 text-[13px] leading-6 text-muted">{description}</p><div className="mt-7 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button><Button type="button" variant={destructive ? "danger" : "primary"} onClick={onConfirm} loading={loading}>{confirmLabel}</Button></div></dialog>;
}

export function BusinessAvatar({ name, logo, color = "#6d5dfc", size = 44 }: { name: string; logo: string | null; color?: string; size?: number }) {
  return <span className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/75 font-display font-bold text-white shadow-sm" style={{ width: size, height: size, background: color, fontSize: size * .4 }}>{logo ? <img src={logo} width={size} height={size} alt={`${name} logo`} className="h-full w-full object-cover"/> : name.charAt(0).toUpperCase()}</span>;
}
