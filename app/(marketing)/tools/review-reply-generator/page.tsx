import type { Metadata } from "next";
import Link from "next/link";
import { DemoForm } from "@/components/marketing/demo-form";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Free Google review reply generator",
  description: "Try a short AI-generated Google review reply in the reviewer's language. No account needed; the sample is not saved or posted.",
  alternates: { canonical: `${siteUrl}/tools/review-reply-generator` },
};

export default function ReviewReplyGeneratorPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Free tool · no account needed</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Free Google review reply generator</h1>
        <p className="mt-5 text-lg leading-8 text-muted">
          Paste one review to get a short example response in the reviewer’s language. The demo is limited to three requests per day per IP address; it does not save reviews or post replies.
        </p>
      </header>
      <div className="mx-auto mt-10 max-w-2xl">
        <DemoForm />
      </div>
      <section className="mx-auto mt-12 max-w-3xl rounded-card border border-border bg-surface p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">Use a draft as a starting point</h2>
        <p className="mt-3 leading-7 text-muted">
          Check every detail before using a reply. Do not include private contact details in a public response, and do not promise a refund or make a medical claim unless your approved policy allows it.
        </p>
        <p className="mt-4 leading-7 text-muted">
          Need to work through several reviews, save your business tone, or share an inbox with a manager? <Link className="font-semibold text-primary-dark underline underline-offset-4 dark:text-amber-300" href="/signup">Create a ReplyMosaic account</Link>.
        </p>
      </section>
    </main>
  );
}
