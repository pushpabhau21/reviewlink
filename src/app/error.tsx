"use client";
import { RefreshCw } from "lucide-react";
import { Brand } from "@/components/brand";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="status-page"><section className="panel max-w-md p-9 text-center"><Brand/><h1 className="mt-8 font-display text-2xl font-bold">A little hiccup.</h1><p className="my-5 text-sm leading-6 text-muted">We couldn&apos;t load this page just now. Please try again in a moment.</p><button onClick={reset} className="btn btn-primary"><RefreshCw size={16}/>Try again</button></section></main>;
}
