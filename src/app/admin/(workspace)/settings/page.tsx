import type { Metadata } from "next";
import { requireOwnerPage } from "@/lib/auth";
import { PasswordForm } from "@/components/password-form";

export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage() {
  await requireOwnerPage();
  return <div><div className="mb-8"><p className="eyebrow mb-2.5 text-violet-500">Your private little workspace</p><h1 className="page-title">A little peace of mind.</h1><p className="mt-3 text-xs leading-6 text-muted">Keep your account secure, and your connections close.</p></div><PasswordForm/></div>;
}
