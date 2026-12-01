import type { Metadata } from "next";
import { requireOwnerPage } from "@/lib/auth";
import { serverBaseUrl, siteName } from "@/lib/origin";
import { BusinessForm } from "@/components/business-form";

export const metadata: Metadata = { title: "Add a business" };
export default async function NewBusinessPage() {
  await requireOwnerPage();
  return <BusinessForm baseUrl={await serverBaseUrl()} siteName={siteName()}/>;
}
