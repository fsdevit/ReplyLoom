import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import { Card } from "@/components/ui";
import { getBlogPost, getBlogPosts, getReadingTime } from "@/lib/blog";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export const metadata: Metadata = {
  title: "Review response guides",
  description: "Practical guides to responding to customer reviews, building a thoughtful reply routine, and writing in your business voice.",
  alternates: { canonical: `${siteUrl}/blog` },
};

export default async function BlogPage() {
  const posts = getBlogPosts();
  const postContents = await Promise.all(posts.map((post) => getBlogPost(post.slug)));
  const readingTimes = postContents.map((post) => getReadingTime(post?.content ?? ""));

  return (
    <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">ReplyMosaic library</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Practical guides to review replies</h1>
        <p className="mt-5 text-lg leading-8 text-muted">Clear guidance for answering feedback with care, protecting customer privacy, and keeping your public replies accurate.</p>
      </header>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {posts.map((post, index) => (
          <Card className="flex flex-col p-6 sm:p-7" key={post.slug}>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-dark dark:text-amber-300">{post.category}</p>
            <h2 className="mt-3 font-display text-2xl font-semibold leading-tight">
              <Link className="rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" href={`/blog/${post.slug}`}>{post.title}</Link>
            </h2>
            <p className="mt-4 flex-1 leading-7 text-muted">{post.description}</p>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm text-muted">
              <span>{new Date(`${post.publishedAt}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</span>
              <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="size-4" />{readingTimes[index]} min read</span>
            </div>
            <Link className="mt-5 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-primary-dark hover:underline dark:text-amber-300" href={`/blog/${post.slug}`}>
              Read the guide <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Card>
        ))}
      </div>
      <p className="mt-10 text-sm text-muted">Written by the ReplyMosaic Editorial Team. These guides are general information, not legal or medical advice.</p>
    </main>
  );
}
