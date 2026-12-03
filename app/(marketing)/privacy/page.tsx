import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/marketing/legal-page";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How ReplyMosaic handles information you provide.",
  alternates: { canonical: `${siteUrl}/privacy` },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="December 2, 2026">
      <p>This draft explains how ReplyMosaic handles information when you browse the site, send a contact message, or use the review-reply demo. It needs legal review before launch.</p>
      <LegalSection title="Information you provide">
        <p>For the public demo, we process the review text, star rating, and business type you submit to prepare a sample reply. The demo does not save that review in a ReplyMosaic account. Do not submit a customer’s private details.</p>
        <p>If you contact us, we process your name, email address, topic, and message to respond. Contact messages are sent through Resend, our email delivery provider.</p>
        <p>If you create an account, we store your profile, business and location details, review text you add, tone preferences, reply drafts, team invitations, and account settings. Reviewers’ personal details are stored only when they are part of the review information you provide. Supabase provides account authentication and database hosting.</p>
      </LegalSection>
      <LegalSection title="AI processing">
        <p>When you request a demo reply or an account reply draft, the review text and selected business tone details are sent to the AI provider configured for ReplyMosaic. The configured provider is Anthropic or OpenAI, selected using the server-side AI_PROVIDER setting. The provider processes the text to return a draft. Do not include private information that is not needed to write a public response.</p>
        <p>AI-generated text can be incorrect or inappropriate. Check every draft and make your own decision before using it.</p>
      </LegalSection>
      <LegalSection title="Account controls">
        <p>From account settings, you can download a copy of your account data or request account deletion. Account deletion cancels an active paid subscription before removing your account and its associated data.</p>
      </LegalSection>
      <LegalSection title="Cookies and analytics">
        <p>ReplyMosaic stores your cookie preference in your browser. Optional analytics are not loaded unless you choose to allow them. Essential storage is used to remember your preference.</p>
        <p>When you use public forms, ReplyMosaic processes your IP address for rate limiting to help prevent abuse. Rate-limit records are kept for the configured limit window.</p>
      </LegalSection>
      <LegalSection title="Google reviews">
        <p>The current public demo does not connect to Google Business Profile and does not scrape Google pages. Review information is only used when a business owner provides it. A future official API connection will require Google’s approval and will be described before it is enabled.</p>
      </LegalSection>
      <LegalSection title="Your choices and contact">
        <p>You may reject optional analytics through the cookie controls. To ask about a contact message or request deletion of information you sent us, use the contact form. To export or delete account data, use the controls in your account settings.</p>
      </LegalSection>
      <LegalSection title="Changes">
        <p>We will update this policy when the service or its data practices change and will revise the date above.</p>
      </LegalSection>
    </LegalPage>
  );
}
