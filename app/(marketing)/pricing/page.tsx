import type { Metadata } from "next";
import { PricingPlans } from "@/components/marketing/pricing-plans";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Choose a ReplyMosaic plan for one location or several.",
  alternates: { canonical: `${process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online"}/pricing` },
};

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <header className="mx-auto mb-11 max-w-3xl text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Pricing</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">The right plan for your locations</h1>
        <p className="mt-5 text-lg leading-8 text-muted">Start with five drafts a month for free. Upgrade when you need more room for your team and review routine.</p>
      </header>
      <PricingPlans />
      <section className="mx-auto mt-14 max-w-3xl rounded-card border border-border bg-surface p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">What you should know</h2>
        <ul className="mt-4 list-inside list-disc space-y-3 text-sm leading-6 text-muted">
          <li>Prices are shown in US dollars. Pro annual billing is $190 per location per year.</li>
          <li>Multi covers up to five locations and is billed monthly at $49.</li>
          <li>ReplyMosaic drafts responses; your team reviews every reply before it is used.</li>
          <li>Google publishing is not connected while the required API access is awaiting approval.</li>
        </ul>
      </section>
    </main>
  );
}
