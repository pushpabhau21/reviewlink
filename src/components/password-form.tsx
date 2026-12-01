"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { passwordSchema } from "@/lib/validation";
import { api } from "@/lib/client-api";
import { Button, Field, useToast } from "./ui";

export function PasswordForm() {
  const [values, setValues] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const toast = useToast();
  async function submit(event: FormEvent) {
    event.preventDefault(); setErrors({}); setDone(false);
    const parsed = passwordSchema.safeParse(values);
    if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]))); return; }
    setLoading(true);
    try { await api("/api/admin/password", { method: "POST", body: JSON.stringify(parsed.data) }); setValues({ currentPassword: "", newPassword: "", confirmPassword: "" }); setDone(true); toast("Password updated. A little peace of mind."); }
    catch (error) { setErrors({ form: error instanceof Error ? error.message : "Please try again." }); }
    finally { setLoading(false); }
  }
  return <section className="panel max-w-[620px] overflow-hidden"><div className="flex items-center gap-3 border-b border-line p-6"><span className="section-icon"><ShieldCheck size={19}/></span><div><h2 className="font-display text-[18px] font-bold">Keep your workspace yours.</h2><p className="mt-1 text-[10px] text-muted">A strong password goes a long way.</p></div></div><form onSubmit={submit} noValidate className="space-y-5 p-6">{([{ key: "currentPassword", label: "Current password", autoComplete: "current-password" }, { key: "newPassword", label: "New password", autoComplete: "new-password" }, { key: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" }] as const).map(({ key, label, autoComplete }) => <Field key={key} id={key} label={label} error={errors[key]} hint={key === "newPassword" ? "At least 12 characters. A memorable, unique passphrase works beautifully." : undefined}><div className="relative"><input id={key} type={visible[key] ? "text" : "password"} value={values[key]} onChange={(e) => { setValues((old) => ({ ...old, [key]: e.target.value })); setErrors((old) => ({ ...old, [key]: "", form: "" })); }} className="input pr-12" autoComplete={autoComplete} required aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `${key}-error` : undefined}/><button type="button" className="icon-button absolute right-0.5 top-0.5" onClick={() => setVisible((old) => ({ ...old, [key]: !old[key] }))} aria-label={`${visible[key] ? "Hide" : "Show"} ${label.toLowerCase()}`}>{visible[key] ? <EyeOff size={15}/> : <Eye size={15}/>}</button></div></Field>)}{errors.form && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs leading-6 text-rose-700">{errors.form}</p>}{done && <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-6 text-emerald-700"><CheckCircle2 size={16} className="mt-1"/>Password changed. Other sessions are now signed out.</p>}<div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5"><p className="max-w-[280px] text-[10px] leading-5 text-muted">Changing your password signs out other sessions. You&apos;ll stay signed in here.</p><Button type="submit" loading={loading} className="!text-[11px]"><KeyRound size={14}/>Update password</Button></div></form></section>;
}
