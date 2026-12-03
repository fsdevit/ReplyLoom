import type { Metadata } from "next";
import { ContactForm } from "@/components/marketing/contact-form";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the ReplyMosaic team with a product, billing, or privacy question.",
  alternates: { canonical: `${siteUrl}/contact` },
};

export default function ContactPage() {
  return (
    <main className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
      <header>
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Contact</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Let’s talk about your reviews</h1>
        <p className="mt-5 max-w-md text-lg leading-8 text-muted">Send a question about ReplyMosaic, billing, or privacy. We’ll reply to the email you provide.</p>
        <p className="mt-6 text-sm leading-6 text-muted">For your safety, please don’t include account passwords, payment card details, or private customer information.</p>
      </header>
      <section aria-label="Contact form" className="rounded-2xl border border-border bg-background p-5 shadow-soft sm:p-8">
        <ContactForm />
      </section>
    </main>
  );
}
