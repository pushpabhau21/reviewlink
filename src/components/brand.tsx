import { cn } from "@/lib/utils";

export function BrandSymbol({ className = "" }: { className?: string }) {
  return <span className={cn("brand-symbol", className)} aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none"><path d="M9.5 14.5 14.5 9.5M8.5 16.5l-1 1a4.25 4.25 0 0 1-6-6l4-4a4.25 4.25 0 0 1 6 0M15.5 7.5l1-1a4.25 4.25 0 0 1 6 6l-4 4a4.25 4.25 0 0 1-6 0" transform="translate(1 0) scale(.92)" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/></svg></span>;
}

export function Brand({ name = "ReviewLink", className = "" }: { name?: string; className?: string }) {
  return <span className={cn("inline-flex items-center gap-2.5 font-display text-[23px] font-bold tracking-[-1px] text-ink", className)}><BrandSymbol />{name}</span>;
}
