import type { Metadata } from "next";
import { requireOwnerPage } from "@/lib/auth";
import { siteName } from "@/lib/origin";
import { AdminShell } from "@/components/admin-shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const owner = await requireOwnerPage();
  return <AdminShell email={owner.email} siteName={siteName()}>{children}</AdminShell>;
}
