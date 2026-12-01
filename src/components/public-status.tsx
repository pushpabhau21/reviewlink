import { Coffee, Link2Off } from "lucide-react";
import { Brand } from "./brand";

export function PublicStatus({ title, description, siteName = "ReviewLink", paused = false, preview = false }: { title: string; description: string; siteName?: string; paused?: boolean; preview?: boolean }) {
  const Icon = paused ? Coffee : Link2Off;
  const Container = preview ? "div" : "main";
  return <Container className={`status-page ${preview ? "status-preview" : ""}`}><div className="status-decoration" aria-hidden="true"/><div className="relative z-10 flex max-w-md flex-col items-center text-center"><Brand name={siteName}/><section className="mt-10 w-full rounded-[32px] border border-white bg-white/75 p-9 shadow-float backdrop-blur-xl"><span className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-100 text-violet-600"><Icon size={32} strokeWidth={1.6}/></span><h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1><p className="mt-4 text-sm leading-7 text-muted">{description}</p></section><p className="mt-8 text-xs text-muted">A little link. A better connection.</p></div></Container>;
}
