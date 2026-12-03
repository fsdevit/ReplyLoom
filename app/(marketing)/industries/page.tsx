import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Industries",
  description: "Explore review response guidance for restaurants, dental clinics, salons, hotels, and gyms.",
  alternates: { canonical: `${siteUrl}/industries` },
};

const industries = [
  { slug: "restaurants", name: "Restaurants", detail: "Respond to feedback about meals, service, waits, and the dining experience." },
  { slug: "dental-clinics", name: "Dental clinics", detail: "Keep public responses discreet and avoid confirming a care relationship." },
  { slug: "salons", name: "Salons", detail: "Acknowledge feedback about consultations, services, and appointment timing." },
  { slug: "hotels", name: "Hotels", detail: "Handle comments about stays without repeating booking or room details." },
  { slug: "gyms", name: "Gyms", detail: "Respond to feedback about classes, equipment, facilities, and the member experience." },
];

export default function IndustriesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">For local businesses</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Review reply guidance for your industry</h1>
        <p className="mt-5 text-lg leading-8 text-muted">Every business has different details to protect and different feedback to address. Start with guidance written for your kind of work.</p>
      </header>

      <section aria-label="Industries" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {industries.map((industry) => (
          <article className="rounded-card border border-border bg-background p-6 shadow-soft" key={industry.slug}>
            <h2 className="font-display text-xl font-semibold">{industry.name}</h2>
            <p className="mt-3 leading-7 text-muted">{industry.detail}</p>
            <Link className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary-dark hover:underline dark:text-amber-300" href={`/for/${industry.slug}`}>
              See {industry.name.toLowerCase()} guidance <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}
