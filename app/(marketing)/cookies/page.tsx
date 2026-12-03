import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/marketing/legal-page";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
export const metadata: Metadata = {
  title: "Cookie policy",
  description: "How ReplyMosaic uses browser storage and optional analytics.",
  alternates: { canonical: `${siteUrl}/cookies` },
};

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie policy" updated="December 2, 2026">
      <p>This draft describes the browser storage and optional analytics used by ReplyMosaic. It needs legal review before launch.</p>
      <LegalSection title="Essential storage">
        <p>We use local browser storage to remember whether you accepted, rejected, or customized optional analytics. This preference storage is needed to honor your choice.</p>
      </LegalSection>
      <LegalSection title="Optional analytics">
        <p>Optional analytics are off until you accept them. You can reject optional analytics or change your choice through the cookie banner when it is shown. No analytics script is loaded unless consent is saved and an analytics script has been configured by the site operator.</p>
      </LegalSection>
      <LegalSection title="Manage your choice">
        <p>Use your browser’s site data controls to remove the saved preference. If you clear it, the cookie banner will ask again the next time you visit.</p>
      </LegalSection>
    </LegalPage>
  );
}
