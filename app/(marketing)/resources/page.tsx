import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, BriefcaseBusiness, ClipboardCheck, ShieldCheck, Sparkles } from "lucide-react";
import { Card } from "@/components/ui";
import { getBlogPosts } from "@/lib/blog";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Resources for review replies",
  description: "Free tools, practical guides, and industry-specific help for writing thoughtful local business review replies.",
  alternates: { canonical: `${siteUrl}/resources` },
};

const collections = [
  {
    href: "/tools/review-reply-generator",
    icon: Sparkles,
    title: "Try a sample reply",
    text: "Generate a short example reply without creating an account.",
    action: "Open the free generator",
  },
  {
    href: "/tools/negative-review-response-templates",
    icon: BookOpenText,
    title: "Browse response templates",
    text: "Start from adaptable examples for common positive, mixed, and difficult reviews.",
    action: "See 12 templates",
  },
  {
    href: "/tools/reply-checker",
    icon: ShieldCheck,
    title: "Check a reply draft",
    text: "Review common privacy and wording risks in your browser before posting.",
    action: "Check a draft privately",
  },
  {
    href: "/how-it-works",
    icon: ClipboardCheck,
    title: "Understand the workflow",
    text: "Learn how tone setup, importing reviews, and human approval fit together.",
    action: "See the three steps",
  },
  {
    href: "/industries",
    icon: BriefcaseBusiness,
    title: "Find your industry guide",
    text: "Explore tailored examples and privacy considerations for local businesses.",
    action: "Browse industry guides",
  },
];

export default function ResourcesPage() {
  const recentPosts = getBlogPosts().slice(0, 4);

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">ReplyMosaic resources</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Practical help for thoughtful review replies</h1>
        <p className="mt-5 text-lg leading-8 text-muted">
          Find a free writing tool, browse industry guidance, or learn a simple process for checking a reply before it goes public.
        </p>
      </header>

      <section aria-label="Free tools and guides" className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map(({ href, icon: Icon, title, text, action }) => (
          <Card className="flex flex-col p-6" key={href}>
            <Icon aria-hidden="true" className="size-6 text-primary-dark dark:text-amber-300" />
            <h2 className="mt-4 font-display text-xl font-semibold">{title}</h2>
            <p className="mt-3 flex-1 leading-7 text-muted">{text}</p>
            <Link className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary-dark hover:underline dark:text-amber-300" href={href}>
              {action} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Card>
        ))}
      </section>

      <section aria-labelledby="recent-guides" className="mt-14 border-t border-border pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">From the library</p>
            <h2 id="recent-guides" className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Guides you can use</h2>
          </div>
          <Link className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary-dark hover:underline dark:text-amber-300" href="/blog">
            All articles <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {recentPosts.map((post) => (
            <li className="rounded-card border border-border bg-background p-5" key={post.slug}>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{post.category}</p>
              <Link className="mt-2 inline-block font-semibold underline-offset-4 hover:underline" href={`/blog/${post.slug}`}>{post.title}</Link>
              <p className="mt-2 text-sm leading-6 text-muted">{post.description}</p>
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-10 rounded-card border border-border bg-surface p-5 text-sm leading-6 text-muted">
        Free tools provide suggestions only. Check facts, remove private information, and approve every reply yourself. The draft checker runs locally in your browser and does not send or save your text.
      </p>
    </main>
  );
}
