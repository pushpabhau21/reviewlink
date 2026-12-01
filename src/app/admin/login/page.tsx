import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentOwner } from "@/lib/auth";
import { siteName } from "@/lib/origin";
import { Brand } from "@/components/brand";
import { LoginForm } from "@/components/login-form";
import { GoogleIcon, InstagramIcon, WhatsappIcon } from "@/components/social-icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Welcome back", robots: { index: false, follow: false } };
export default async function LoginPage() {
  if (await currentOwner()) redirect("/admin");
  return <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#f4f1f9] p-5 sm:p-10">
    <div aria-hidden="true" className="absolute -left-48 -top-52 h-[600px] w-[600px] rounded-full border border-white/80"/><div aria-hidden="true" className="absolute -bottom-56 -right-32 h-[600px] w-[600px] rounded-full border border-white/80"/>
    <div className="relative grid w-full max-w-[990px] overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_30px_100px_-35px_#58437335] lg:grid-cols-[1fr_1.03fr]">
      <aside className="relative hidden min-h-[600px] overflow-hidden bg-[#ece7fa] px-11 pb-10 pt-12 lg:block"><span className="rounded-full border border-violet-300/30 bg-white/35 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[1.7px] text-violet-800">Every connection starts here</span><h2 className="relative z-10 mt-7 font-display text-[39px] font-bold leading-[1.12] tracking-[-1.8px] text-[#493568]">A little link.<br/>A better connection.</h2><p className="relative z-10 mt-4 max-w-[265px] text-xs leading-6 text-[#80718e]">Your reviews, follows and conversations.<br/>All together. One scan away.</p><img src="/images/connect-card-cutout.webp" alt="" width={440} height={440} className="absolute -bottom-12 -right-5 h-[400px] w-[400px] object-contain mix-blend-multiply"/><div className="absolute bottom-10 left-11 z-10 flex -space-x-1.5"><span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#ece7fa] bg-white"><GoogleIcon width={16} height={16}/></span><span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#ece7fa] bg-[#c5357c] text-white"><InstagramIcon width={18} height={18}/></span><span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#ece7fa] bg-[#25b77c] text-white"><WhatsappIcon width={16} height={16}/></span></div></aside>
      <section className="flex flex-col justify-center px-7 py-12 sm:px-12 lg:px-14"><Brand name={siteName()}/><div className="mt-12"><p className="eyebrow mb-3 text-violet-500">Your business, connected</p><h1 className="font-display text-[32px] font-bold tracking-[-1.2px]">Welcome back.</h1><p className="mt-2 text-[12px] leading-6 text-muted">Sign in and turn little moments into lasting connections.</p></div><LoginForm/></section>
    </div>
    <p className="absolute bottom-4 text-[10px] text-[#a297af]">Simple for you. Seamless for your customers.</p>
  </main>;
}
