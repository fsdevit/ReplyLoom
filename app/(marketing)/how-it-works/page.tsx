import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "How it works",
  description: "See how ReplyMosaic helps a local business import reviews, prepare replies, and approve each response before use.",
  alternates: { canonical: `${siteUrl}/how-it-works` },
};

const steps = [
  {
    number: "01",
    title: "Set your voice",
    text: "Choose a tone, add rules about what to say or avoid, and optionally provide examples written by your business. These settings help guide future drafts.",
  },
  {
    number: "02",
    title: "Bring in reviews",
    text: "Add a review by hand, paste a set of reviews, or import a CSV. Review the parsed details before saving so the author, rating, and date are correct.",
  },
  {
    number: "03",
    title: "Review and use a draft",
    text: "Generate reply options, edit the one you want, and check its facts and privacy. Copy the approved wording or use the official publishing connection only if it has been approved and enabled.",
  },
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">How it works</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">From review to approved reply in three steps</h1>
        <p className="mt-5 text-lg leading-8 text-muted">ReplyMosaic helps your team keep review responses organized without taking the final decision away from you.</p>
      </header>

      <ol className="mt-10 grid gap-4 lg:grid-cols-3">
        {steps.map((step) => (
          <li className="rounded-card border border-border bg-background p-6 shadow-soft sm:p-7" key={step.number}>
            <p className="text-sm font-bold tracking-widest text-primary-dark dark:text-amber-300">STEP {step.number}</p>
            <h2 className="mt-3 font-display text-2xl font-semibold">{step.title}</h2>
            <p className="mt-3 leading-7 text-muted">{step.text}</p>
          </li>
        ))}
      </ol>

      <section className="mt-10 grid gap-6 rounded-card bg-surface p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 className="font-display text-2xl font-semibold">You approve every reply</h2>
          <p className="mt-3 max-w-3xl leading-7 text-muted">
            A draft can be wrong or miss important context. Check names, policies, and details yourself. Do not include private customer information in a public response, and do not promise an action your business has not approved.
          </p>
        </div>
        <Link className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-5 font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/tools/review-reply-generator">Try the free tool</Link>
      </section>
    </main>
  );
}
