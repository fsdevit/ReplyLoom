import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/marketing/legal-page";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
export const metadata: Metadata = {
  title: "Terms of service",
  description: "Draft terms for using ReplyMosaic.",
  alternates: { canonical: `${siteUrl}/terms` },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="December 2, 2026">
      <p>These draft terms describe the proposed use of ReplyMosaic. They need review by qualified legal counsel before launch.</p>
      <LegalSection title="The service">
        <p>ReplyMosaic helps local businesses organize review text and prepare suggested replies. Features may change as the product develops. Google Business Profile access is not available until the required Google approval is received.</p>
      </LegalSection>
      <LegalSection title="You review every reply">
        <p>ReplyMosaic provides suggestions, not approved statements on your behalf. You must review and edit each reply before copying, publishing, or otherwise using it. ReplyMosaic does not post a reply automatically.</p>
      </LegalSection>
      <LegalSection title="Your responsibilities">
        <p>Only submit content you are allowed to use. Do not use the service to disclose private information, mislead reviewers, or make promises your business cannot honor. You are responsible for confirming that a reply is accurate and appropriate.</p>
      </LegalSection>
      <LegalSection title="AI-generated suggestions">
        <p>Generated replies may be incomplete or incorrect. They are not legal, medical, or other professional advice. You are responsible for checking facts, tone, language, and compliance before using a suggestion.</p>
      </LegalSection>
      <LegalSection title="Plans and billing">
        <p>Plan descriptions and prices are shown on the pricing page. Paid billing features will be available only after the billing service is connected. Any applicable cancellation and refund terms will be provided before a purchase is accepted.</p>
      </LegalSection>
      <LegalSection title="Questions">
        <p>For questions about these terms, contact us through the ReplyMosaic contact page.</p>
      </LegalSection>
    </LegalPage>
  );
}
