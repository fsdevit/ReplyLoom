import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Features",
  description: "Explore ReplyMosaic tools for drafting, reviewing, organizing, and learning from local business reviews.",
  alternates: { canonical: `${siteUrl}/features` },
};

const features = [
  {
    title: "Replies in your tone",
    text: "Set a tone, add writing rules, and share examples your business has written. Drafts remain editable so your team can make the final wording yours.",
  },
  {
    title: "Replies in the reviewer’s language",
    text: "The reply generator uses the detected review language where supported by your configured AI provider. Check phrasing and meaning before posting.",
  },
  {
    title: "Urgent review alerts",
    text: "Flag reviews that mention potential safety concerns or other urgent issues, then route the concern to a person who can assess it.",
  },
  {
    title: "Topic insights",
    text: "Group imported feedback into topics such as service, wait time, cleanliness, and quality to help spot recurring feedback.",
  },
  {
    title: "Team access",
    text: "Invite a manager to help review and approve drafts. Billing and owner-only settings remain restricted to the business owner.",
  },
  {
    title: "A review QR card",
    text: "When a location has a valid Google review link, create a QR code and printable counter card that points to that link.",
  },
];

export default function FeaturesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">ReplyMosaic features</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">A practical toolkit for review work</h1>
        <p className="mt-5 text-lg leading-8 text-muted">Bring feedback into one place, prepare a useful response, and keep a person responsible for the final decision.</p>
      </header>

      <section aria-label="ReplyMosaic features" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <article className="rounded-card border border-border bg-background p-6 shadow-soft" key={feature.title}>
            <h2 className="font-display text-xl font-semibold">{feature.title}</h2>
            <p className="mt-3 leading-7 text-muted">{feature.text}</p>
          </article>
        ))}
      </section>

      <p className="mt-7 rounded-card border border-border bg-surface p-5 text-sm leading-6 text-muted">
        Google Business Profile connection and publishing are unavailable until official API access is approved and the integration is enabled. Paste and CSV import remain available without that connection.
      </p>

      <Link className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-5 font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/pricing">
        Compare plans <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </main>
  );
}
