import type { Metadata } from "next";
import { FaqList } from "@/components/marketing/faq-list";
import { faqJsonLd } from "@/lib/faq";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Learn how ReplyMosaic drafts review replies and keeps your team in control.",
  alternates: { canonical: `${siteUrl}/faq` },
};

export default function FaqPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd()).replace(/</g, "\\u003c") }} />
      <header className="mb-8">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">FAQ</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Questions about review replies</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-muted">Clear answers about the demo, AI drafts, Google access, and who approves a reply.</p>
      </header>
      <FaqList />
    </main>
  );
}
