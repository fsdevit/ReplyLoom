import type { Metadata } from "next";
import Link from "next/link";
import { ReviewTemplates } from "@/components/marketing/review-templates";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Negative review response templates",
  description: "Copy 12 practical review-response templates for service problems, mixed feedback, rating-only reviews, and sensitive concerns.",
  alternates: { canonical: `${siteUrl}/tools/negative-review-response-templates` },
};

export default function NegativeReviewTemplatesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="mx-auto mb-10 max-w-3xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Free writing guide</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Negative review response templates</h1>
        <p className="mt-5 text-lg leading-8 text-muted">
          Start with a clear, respectful response, then replace the bracketed details with facts you have checked. These are writing aids, not automatic replies.
        </p>
      </header>
      <ReviewTemplates />
      <section className="mx-auto mt-12 max-w-3xl rounded-card border border-border bg-surface p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">Before you use a template</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-muted">
          <li>Respond to the concern the reviewer actually described; do not guess at missing details.</li>
          <li>Keep private contact, payment, health, booking, and account details out of public replies.</li>
          <li>Do not promise a refund, discount, fix, or other action unless you are authorized and know it will happen.</li>
          <li>For safety, legal, or medical concerns, follow your organization’s established escalation process.</li>
        </ul>
        <p className="mt-4 text-sm leading-6 text-muted">
          Want a draft shaped around your own tone? <Link className="font-semibold text-primary-dark underline underline-offset-4 dark:text-amber-300" href="/tools/review-reply-generator">Try the free review reply generator</Link>.
        </p>
      </section>
    </main>
  );
}
