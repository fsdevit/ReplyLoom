import type { Metadata } from "next";
import Link from "next/link";
import { ReplyChecker } from "@/components/marketing/reply-checker";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Free public reply checker",
  description: "Check a review reply draft for length, contact details, offers, and sensitive wording. Your text stays in your browser.",
  alternates: { canonical: `${siteUrl}/tools/reply-checker` },
};

export default function ReplyCheckerPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="mx-auto mb-10 max-w-3xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Free, private writing tool</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Check your reply before it goes public</h1>
        <p className="mt-5 text-lg leading-8 text-muted">
          Catch a few common wording and privacy risks before posting. The check runs in your browser; your draft is never sent to ReplyMosaic.
        </p>
      </header>

      <ReplyChecker />

      <section className="mx-auto mt-12 max-w-3xl rounded-card border border-border bg-surface p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">What this check can and cannot do</h2>
        <p className="mt-3 leading-7 text-muted">
          It looks for a few patterns such as long replies, email addresses, phone numbers, offers, medical terms, and legal admissions. It cannot tell whether a statement is true, whether you have permission to make an offer, or whether the reply protects every kind of private information.
        </p>
        <p className="mt-3 leading-7 text-muted">
          Read the whole reply before using it. Verify every fact, remove customer details, and have a qualified person review medical, legal, safety, or other sensitive concerns. The checker is not legal, medical, or compliance advice.
        </p>
        <p className="mt-4 text-sm leading-6 text-muted">
          Need a starting point instead? <Link className="font-semibold text-primary-dark underline underline-offset-4 dark:text-amber-300" href="/tools/negative-review-response-templates">Browse the response templates</Link> or <Link className="font-semibold text-primary-dark underline underline-offset-4 dark:text-amber-300" href="/tools/review-reply-generator">try a sample reply</Link>.
        </p>
      </section>
    </main>
  );
}
