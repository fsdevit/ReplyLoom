import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/marketing/legal-page";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
export const metadata: Metadata = {
  title: "Refund policy",
  description: "Draft refund information for ReplyMosaic subscriptions.",
  alternates: { canonical: `${siteUrl}/refunds` },
};

export default function RefundsPage() {
  return (
    <LegalPage title="Refund policy" updated="December 2, 2026">
      <p>This draft refund policy is not final and needs legal review before launch.</p>
      <LegalSection title="Before billing is enabled">
        <p>Paid subscriptions are not available through this public site yet. No payment is taken here. Final cancellation and refund terms will be shown before paid billing is enabled.</p>
      </LegalSection>
      <LegalSection title="Questions about a payment">
        <p>If you have an existing ReplyMosaic billing question, contact us with the email address associated with the account and a brief description. Do not send full payment card numbers or security codes.</p>
      </LegalSection>
    </LegalPage>
  );
}
