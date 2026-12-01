"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { api } from "@/lib/client-api";
import { loginSchema } from "@/lib/validation";
import { Button, Field } from "./ui";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    const result = loginSchema.safeParse({ email, password });
    if (!result.success) { setError(result.error.issues[0].message); return; }
    setLoading(true);
    try { await api("/api/auth/login", { method: "POST", body: JSON.stringify(result.data) }); router.replace("/admin"); router.refresh(); }
    catch (error) { setError(error instanceof Error ? error.message : "Please try again."); setLoading(false); }
  }
  return <form onSubmit={submit} noValidate className="mt-8 space-y-5">
    <Field id="email" label="Email address"><div className="relative"><Mail size={16} className="pointer-events-none absolute left-3.5 top-[15px] text-[#a193b2]"/><input id="email" type="email" autoComplete="username" required className="input pl-10" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourbusiness.com"/></div></Field>
    <Field id="password" label="Password"><div className="relative"><LockKeyhole size={16} className="pointer-events-none absolute left-3.5 top-[15px] text-[#a193b2]"/><input id="password" type={visible ? "text" : "password"} autoComplete="current-password" required className="input pl-10 pr-12" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password"/><button type="button" className="icon-button absolute right-0.5 top-0.5" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div></Field>
    {error && <p role="alert" className="rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs leading-6 text-rose-700">{error}</p>}
    <Button type="submit" loading={loading} className="!mt-7 min-h-12 w-full">{loading ? "Signing you in…" : "Sign in to your workspace"}{!loading && <ArrowRight size={16} className="ml-auto"/>}</Button>
    <p className="flex items-center justify-center gap-1.5 pt-1 text-[10px] text-muted"><LockKeyhole size={11}/>A secure space, just for your business.</p>
  </form>;
}
