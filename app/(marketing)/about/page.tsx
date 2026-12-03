import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "About ReplyMosaic",
  description: "Learn about ReplyMosaic’s practical approach to review replies: useful drafts, clear guardrails, and a person in control.",
  alternates: { canonical: `${siteUrl}/about` },
};

const principles = [
  {
    title: "The owner stays in control",
    text: "ReplyMosaic prepares editable drafts. A business owner or manager checks the wording and decides whether to copy or post it.",
  },
  {
    title: "A reply should sound like the business",
    text: "Tone settings and owner-written examples guide the draft. The goal is a starting point that feels familiar, not a voice that replaces yours.",
  },
  {
    title: "Public replies need care",
    text: "A review response should stay respectful, avoid private details, and never invent a policy or promise. Sensitive conversations belong in an appropriate private channel.",
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">About ReplyMosaic</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">A more thoughtful way to answer reviews</h1>
        <p className="mt-5 text-lg leading-8 text-muted">
          ReplyMosaic is designed for local businesses that want to respond consistently without turning every public reply into a rushed task. It helps organize feedback and prepare a draft in the business’s voice and the reviewer’s language.
        </p>
      </header>

      <section aria-labelledby="principles-heading" className="mt-12">
        <h2 id="principles-heading" className="font-display text-2xl font-semibold sm:text-3xl">How we approach the work</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {principles.map((principle) => (
            <article className="rounded-card border border-border bg-background p-6 shadow-soft" key={principle.title}>
              <h3 className="text-lg font-semibold">{principle.title}</h3>
              <p className="mt-3 leading-7 text-muted">{principle.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-card bg-ink p-6 text-white sm:p-9">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">Built around a human review step</h2>
        <p className="mt-3 max-w-3xl leading-7 text-slate-200">
          A generated reply is only a draft. Check that it reflects what happened, remove anything that should not be public, and confirm any next step before you use it.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="inline-flex min-h-11 items-center rounded-control bg-primary px-4 font-semibold text-ink hover:bg-amber-300" href="/tools/review-reply-generator">Try a sample reply</Link>
          <Link className="inline-flex min-h-11 items-center rounded-control border border-white/30 px-4 font-semibold hover:bg-white/10" href="/how-it-works">See how it works</Link>
        </div>
      </section>
    </main>
  );
}
