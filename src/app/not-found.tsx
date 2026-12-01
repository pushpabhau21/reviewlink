import { PublicStatus } from "@/components/public-status";
export default function NotFound() { return <PublicStatus title="A little lost?" description="We couldn't find this page. The link may have changed — please ask the business for their latest QR code or NFC link." siteName={process.env.SITE_NAME || "ReviewLink"}/>; }
