"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, ChevronRight, CreditCard, LayoutGrid, Loader2, LockKeyhole, LogOut, Nfc, Settings2 } from "lucide-react";
import { useState } from "react";
import { Brand } from "./brand";
import { ToastProvider, useToast } from "./ui";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/admin", label: "Businesses", icon: LayoutGrid },
  { href: "/admin/cards", label: "Cards", icon: CreditCard },
  { href: "/admin/settings", label: "Settings", icon: Settings2 },
];

function ShellContent({ children, email, siteName }: { children: React.ReactNode; email: string; siteName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [loggingOut, setLoggingOut] = useState(false);
  const active = pathname.startsWith("/admin/cards") ? "Cards" : pathname.startsWith("/admin/settings") ? "Settings" : "Businesses";
  async function logout() {
    setLoggingOut(true);
    try { await api("/api/auth/logout", { method: "POST" }); router.push("/admin/login"); router.refresh(); }
    catch (error) { toast(error instanceof Error ? error.message : "Please try again.", true); setLoggingOut(false); }
  }
  return <div>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-white focus:p-4">Skip to content</a>
    <aside className="admin-sidebar">
      <Link href="/admin" className="flex h-[90px] items-center px-7" aria-label={`${siteName} workspace`}><Brand name={siteName}/></Link>
      <div className="px-4 pt-8"><p className="eyebrow mb-4 px-3">Workspace</p><nav className="space-y-1.5" aria-label="Main navigation">{navigation.slice(0, 2).map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={cn("admin-nav-link", active === label && "active")} aria-current={active === label ? "page" : undefined}><Icon size={18} strokeWidth={1.7}/>{label}</Link>)}</nav><p className="eyebrow mb-4 mt-9 px-3">Preferences</p><Link href="/admin/settings" className={cn("admin-nav-link", active === "Settings" && "active")} aria-current={active === "Settings" ? "page" : undefined}><Settings2 size={18} strokeWidth={1.7}/>Settings</Link></div>
      <div className="absolute bottom-0 left-0 right-0">
        <div className="mx-5 mb-7 rounded-2xl border border-violet-100 bg-gradient-to-br from-[#f7f2fe] to-[#fcfafd] p-4"><span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-violet-500 shadow-sm"><Nfc size={18}/></span><h3 className="font-display text-[13px] font-bold">Small tap. Big connection.</h3><p className="mt-2 text-[11px] leading-[1.8] text-muted">Print once. Connect forever.<br/>Meet your dynamic card codes.</p><Link href="/admin/cards" className="mt-3 inline-flex min-h-8 items-center gap-2 text-[11px] font-semibold text-violet-700">Explore cards <ArrowUpRight size={13}/></Link></div>
        <div className="flex items-center gap-3 border-t border-line px-6 py-5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] border-white bg-[#ece5f8] font-display text-xs font-bold text-violet-700 shadow-sm">O</span><div className="min-w-0"><p className="text-[11px] font-semibold">Business owner</p><p className="mt-1 truncate text-[10px] text-muted" title={email}>{email}</p></div></div>
      </div>
    </aside>
    <div className="admin-main">
      <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-line bg-white/90 px-5 backdrop-blur-xl sm:px-8 lg:px-[42px]">
        <div className="hidden items-center gap-3 text-[11px] lg:flex"><span className="text-muted">{siteName}</span><ChevronRight size={12} className="text-[#b7b0bf]"/><span className="font-medium text-[#5c5367]">{active}</span></div>
        <Link className="lg:hidden" href="/admin"><Brand name={siteName} className="text-xl"/></Link>
        <div className="flex items-center gap-4"><span className="hidden items-center gap-1.5 text-[10px] text-muted sm:flex"><LockKeyhole size={12}/>Your private workspace</span><span className="hidden h-5 w-px bg-line sm:block"/><button className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-[11px] font-medium text-[#746a80] hover:bg-violet-50 hover:text-violet-700" onClick={logout} disabled={loggingOut}>{loggingOut ? <Loader2 size={15} className="animate-spin"/> : <LogOut size={15}/>}<span className="hidden sm:block">Logout</span><span className="sr-only sm:hidden">Logout</span></button></div>
      </header>
      <main id="main-content" className="admin-content">{children}</main>
      <footer className="mx-7 mb-6 hidden items-center justify-between border-t border-line pt-5 text-[10px] text-[#a097aa] sm:flex lg:mx-[42px]"><span>Made for meaningful connections.</span><span>{siteName} <span className="px-1">·</span> A little link goes a long way.</span></footer>
    </div>
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Mobile navigation">{navigation.map(({ href, label, icon: Icon }) => <Link href={href} key={href} className={cn("flex min-h-[65px] flex-1 flex-col items-center justify-center gap-1.5 text-[10px]", active === label ? "font-semibold text-violet-700" : "text-muted")} aria-current={active === label ? "page" : undefined}><Icon size={19} strokeWidth={active === label ? 2 : 1.6}/>{label}</Link>)}</nav>
  </div>;
}
export function AdminShell(props: { children: React.ReactNode; email: string; siteName: string }) { return <ToastProvider><ShellContent {...props}/></ToastProvider>; }
