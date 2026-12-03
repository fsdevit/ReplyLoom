import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, BellRing, ChartNoAxesCombined, Globe2, MessageSquareText, QrCode, ShieldCheck, UsersRound } from "lucide-react";
import { DemoForm } from "@/components/marketing/demo-form";
import { FaqList } from "@/components/marketing/faq-list";
import { PricingPlans } from "@/components/marketing/pricing-plans";
import { Badge, Card } from "@/components/ui";
import { faqJsonLd } from "@/lib/faq";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: { absolute: "ReplyMosaic: AI Replies for Google Reviews" },
  description:
    "Answer every Google review in your own tone and language in seconds. Flag angry customers, see trends, and build a better local reputation.",
  alternates: {
    canonical: siteUrl,
    languages: {
      "en-US": siteUrl,
      "pt-BR": `${siteUrl}/pt`,
      "x-default": siteUrl,
    },
  },
  openGraph: {
    title: "ReplyMosaic: AI Replies for Google Reviews",
    description:
      "Answer every Google review in your own tone and language in seconds. Flag angry customers, see trends, and build a better local reputation.",
    url: siteUrl,
    siteName: "ReplyMosaic",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ReplyMosaic review replies in your voice" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ReplyMosaic: AI Replies for Google Reviews",
    description:
      "Answer every Google review in your own tone and language in seconds. Flag angry customers, see trends, and build a better local reputation.",
    images: ["/opengraph-image"],
  },
};

const features = [
  { icon: MessageSquareText, title: "Replies in your tone", text: "Set a few clear writing preferences so drafts sound like your business, not a script." },
  { icon: Globe2, title: "Replies in any language", text: "Draft a response in the language used by the reviewer, then check it before you use it." },
  { icon: BellRing, title: "Urgent review alerts", text: "Bring low-rated reviews to your attention so your team can respond thoughtfully." },
  { icon: ChartNoAxesCombined, title: "Topic insights", text: "See recurring themes in your reviews, such as service, wait time, or cleanliness." },
  { icon: UsersRound, title: "Team access", text: "Give managers a shared place to prepare replies while keeping the owner in control." },
  { icon: QrCode, title: "QR page for new reviews", text: "Make it easy for guests to find your review page with a printable QR code." },
];

const industries = [
  { name: "Restaurants", href: "/for/restaurants", icon: "01" },
  { name: "Dental clinics", href: "/for/dental-clinics", icon: "02" },
  { name: "Salons", href: "/for/salons", icon: "03" },
  { name: "Hotels", href: "/for/hotels", icon: "04" },
  { name: "Gyms", href: "/for/gyms", icon: "05" },
];

const examples = [
  {
    rating: 5,
    title: "Example · 5-star review",
    review: "Fresh pasta and a lovely welcome. We had a great evening and will be back.",
    reply: "Thank you for spending your evening with us. We’re glad you enjoyed the pasta and felt welcome. We’ll be happy to see you again.",
    type: "Restaurant",
  },
  {
    rating: 3,
    title: "Example · 3-star review",
    review: "The haircut was good, but I waited about 20 minutes past my appointment.",
    reply: "Thank you for letting us know. We’re glad you liked your haircut, and we’re sorry the wait affected your visit. We’ll keep working to stay on schedule.",
    type: "Salon",
  },
  {
    rating: 1,
    title: "Example · 1-star review",
    review: "The room wasn’t ready at check-in and no one explained what was happening.",
    reply: "We’re sorry your arrival felt frustrating and that you weren’t kept informed. Thank you for bringing this to our attention. Please contact our team so we can understand more about your stay.",
    type: "Hotel",
  },
];

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "ReplyMosaic",
  url: siteUrl,
  logo: `${siteUrl}/icons/icon-512.png`,
  description: "AI-assisted review replies for local businesses.",
};

const softwareJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "ReplyMosaic",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description: "Draft, review, and manage thoughtful replies to local business reviews.",
  offers: [
    { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
    { "@type": "Offer", name: "Pro", price: "19", priceCurrency: "USD", priceSpecification: { "@type": "UnitPriceSpecification", unitText: "per location per month" } },
    { "@type": "Offer", name: "Pro annual", price: "190", priceCurrency: "USD", priceSpecification: { "@type": "UnitPriceSpecification", unitText: "per location per year" } },
    { "@type": "Offer", name: "Multi", price: "49", priceCurrency: "USD", priceSpecification: { "@type": "UnitPriceSpecification", unitText: "per month, up to 5 locations" } },
  ],
};

function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(softwareJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd()) }} />
      <main>
        <section className="relative overflow-hidden border-b border-border bg-surface">
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 size-[34rem] rounded-full bg-primary/15 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:px-8 lg:py-24">
            <div className="max-w-2xl">
              <Badge><span className="mr-2 size-1.5 rounded-full bg-primary-dark dark:bg-amber-300" />Made for local businesses</Badge>
              <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">Every review answered. In your voice.</h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-muted">Paste a review and get a reply that sounds like you, in the reviewer’s language. You stay in control of every response.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-primary px-6 font-semibold text-ink transition-colors hover:bg-primary-dark hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2" href="#demo">Try it on a review <ArrowRight aria-hidden="true" className="size-4" /></a>
                <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 font-semibold text-foreground hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" href="#how-it-works">See how it works <ArrowDown aria-hidden="true" className="size-4" /></a>
              </div>
              <div className="mt-8 flex items-center gap-2 text-sm text-muted">
                <ShieldCheck aria-hidden="true" className="size-4 text-success" />
                <span>Every draft is yours to review. Nothing posts automatically.</span>
              </div>
            </div>
            <div className="scroll-mt-24" id="demo">
              <DemoForm />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8" id="how-it-works">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">A simple review routine</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">From review to ready-to-check reply</h2>
            <p className="mt-4 leading-7 text-muted">Keep your business voice and your approval in the loop at every step.</p>
          </div>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { number: "01", title: "Tell us how you talk", text: "Choose a tone and add the phrases your team uses—or avoids." },
              { number: "02", title: "Add your reviews", text: "Paste a review or import a CSV. Google connection is waiting for approval." },
              { number: "03", title: "Approve and post", text: "Edit the draft, approve it, then copy it or publish when the official connection is available." },
            ].map((step) => (
              <li className="rounded-card border border-border bg-background p-6 shadow-soft" key={step.number}>
                <span className="font-display text-3xl font-medium text-primary-dark dark:text-amber-300">{step.number}</span>
                <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">A few examples</p>
                <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Thoughtful replies start with listening</h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-muted">These sample replies are illustrations, not customer testimonials. Review every draft before using it.</p>
            </div>
            <div className="mt-9 grid gap-5 lg:grid-cols-3">
              {examples.map((example) => (
                <Card className="p-5 sm:p-6" key={example.title}>
                  <div className="flex items-center justify-between gap-3">
                    <Badge className="bg-surface text-foreground">{example.title}</Badge>
                    <span aria-label={`${example.rating} out of 5 stars`} className="flex shrink-0 text-amber-500" role="img">{Array.from({ length: 5 }, (_, index) => <span aria-hidden="true" key={index}>{index < example.rating ? "★" : "☆"}</span>)}</span>
                  </div>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-muted">{example.type} · Review</p>
                  <blockquote className="mt-2 min-h-20 text-sm leading-6 text-foreground">“{example.review}”</blockquote>
                  <div className="my-5 border-t border-border" />
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary-dark dark:text-amber-300">Example reply</p>
                  <p className="mt-2 text-sm leading-6 text-foreground">{example.reply}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Made for the work behind the counter</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">A little more care in every reply</h2>
          </div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <article className="rounded-card border border-border bg-background p-6 transition-colors hover:bg-surface" key={title}>
                <span className="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary-dark dark:text-amber-300"><Icon aria-hidden="true" className="size-5" /></span>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-ink py-16 text-white sm:py-20" id="industries">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-amber-300">Built for local service</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Your work is personal. Your replies should be, too.</h2>
            </div>
            <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {industries.map((industry) => (
                <Link className="group flex min-h-28 flex-col justify-between rounded-card border border-white/15 bg-white/5 p-5 transition-colors hover:border-primary hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" href={industry.href} key={industry.href}>
                  <span className="text-xs font-semibold text-amber-300">{industry.icon}</span>
                  <span className="flex items-center justify-between gap-2 font-semibold">{industry.name}<ArrowRight aria-hidden="true" className="size-4 text-amber-300 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8" id="pricing">
          <div className="mx-auto mb-9 max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Straightforward plans</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Start small. Add locations when you’re ready.</h2>
            <p className="mt-4 leading-7 text-muted">Choose the plan that fits the way your business works today.</p>
          </div>
          <PricingPlans />
        </section>

        <section className="bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Good to know</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Questions from local business owners</h2>
            </div>
            <FaqList limit={9} />
            <Link className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-primary-dark hover:underline dark:text-amber-300" href="/faq">Read all questions <ArrowRight aria-hidden="true" className="size-4" /></Link>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl bg-primary p-7 text-ink sm:p-12 lg:p-14">
            <div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-ink/75">A good reply starts here</p>
                <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">Give your next review a thoughtful answer.</h2>
                <p className="mt-4 max-w-xl leading-7 text-ink/80">Try one review in the demo. No account is needed, and nothing is published.</p>
              </div>
              <a className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-control bg-ink px-6 font-semibold text-white transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-primary" href="#demo">Try the demo <ArrowRight aria-hidden="true" className="size-4" /></a>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
