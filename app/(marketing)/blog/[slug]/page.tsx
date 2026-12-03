import { Children, isValidElement, type ComponentProps, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import { ArrowLeft, Clock3 } from "lucide-react";
import { getBlogPost, getBlogPosts, getReadingTime, getTableOfContents, slugifyHeading } from "@/lib/blog";

type PageProps = { params: Promise<{ slug: string }> };
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";

export function generateStaticParams() {
  return getBlogPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return { title: "Article not found" };
  const url = `${siteUrl}/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      publishedTime: new Date(`${post.publishedAt}T12:00:00Z`).toISOString(),
      authors: [post.author],
    },
  };
}

function textFromChildren(children: ReactNode): string {
  return Children.toArray(children).map((child) => {
    if (typeof child === "string" || typeof child === "number") return String(child);
    if (isValidElement<{ children?: ReactNode }>(child)) return textFromChildren(child.props.children);
    return "";
  }).join("");
}

const mdxComponents = {
  h2: ({ children, ...props }: ComponentProps<"h2">) => (
    <h2 {...props} className="mb-4 mt-10 scroll-mt-24 font-display text-2xl font-semibold tracking-tight sm:text-3xl" id={slugifyHeading(textFromChildren(children))}>{children}</h2>
  ),
  h3: ({ children, ...props }: ComponentProps<"h3">) => (
    <h3 {...props} className="mb-3 mt-8 scroll-mt-24 text-xl font-semibold" id={slugifyHeading(textFromChildren(children))}>{children}</h3>
  ),
  p: (props: ComponentProps<"p">) => <p {...props} className="my-5 leading-8 text-foreground/90" />,
  ul: (props: ComponentProps<"ul">) => <ul {...props} className="my-5 list-disc space-y-2 pl-6 leading-7 text-foreground/90" />,
  ol: (props: ComponentProps<"ol">) => <ol {...props} className="my-5 list-decimal space-y-2 pl-6 leading-7 text-foreground/90" />,
  li: (props: ComponentProps<"li">) => <li {...props} className="pl-1" />,
  blockquote: (props: ComponentProps<"blockquote">) => <blockquote {...props} className="my-6 border-l-4 border-primary pl-5 text-muted" />,
  a: (props: ComponentProps<"a">) => <a {...props} className="font-medium text-primary-dark underline underline-offset-4 dark:text-amber-300" />,
};

export default async function BlogArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const { content } = await compileMDX({ source: post.content, components: mdxComponents });
  const tableOfContents = getTableOfContents(post.content);
  const readingTime = getReadingTime(post.content);
  const publishedAt = new Date(`${post.publishedAt}T12:00:00Z`).toISOString();
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: publishedAt,
    dateModified: publishedAt,
    author: { "@type": "Organization", name: post.author, url: siteUrl },
    publisher: {
      "@type": "Organization",
      name: "ReplyMosaic",
      url: siteUrl,
      logo: { "@type": "ImageObject", url: `${siteUrl}/icons/icon-512.png` },
    },
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c") }} />
      <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-dark hover:underline dark:text-amber-300" href="/blog">
        <ArrowLeft aria-hidden="true" className="size-4" /> All guides
      </Link>
      <article className="mx-auto mt-8 max-w-3xl">
        <header className="border-b border-border pb-7">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">{post.category}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{post.title}</h1>
          <p className="mt-5 text-lg leading-8 text-muted">{post.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
            <span>By {post.author}</span>
            <time dateTime={publishedAt}>{new Date(publishedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</time>
            <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="size-4" />{readingTime} min read</span>
          </div>
        </header>
        <div className="my-8 rounded-card border border-border bg-surface p-5 sm:p-6">
          <h2 className="text-base font-semibold">On this page</h2>
          <nav aria-label="Table of contents">
            <ol className="mt-3 space-y-2">
              {tableOfContents.map((item) => (
                <li className={item.level === 3 ? "ml-4" : ""} key={`${item.id}-${item.level}`}>
                  <a className="text-sm leading-6 text-primary-dark underline-offset-4 hover:underline dark:text-amber-300" href={`#${item.id}`}>{item.title}</a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        <div className="max-w-none">{content}</div>
        <aside className="mt-12 rounded-card border border-border bg-surface p-6" aria-label="About the author">
          <p className="text-sm font-semibold">About the author</p>
          <p className="mt-2 text-sm leading-7 text-muted">
            The ReplyMosaic Editorial Team writes practical guidance for local business owners and managers. This article is general information, not legal or medical advice.
          </p>
        </aside>
        <aside className="mt-6 rounded-card bg-ink p-6 text-white sm:p-8">
          <h2 className="font-display text-2xl font-semibold">Make your next reply sound like your business</h2>
          <p className="mt-3 leading-7 text-slate-200">Try a sample reply, or see how ReplyMosaic helps teams review and manage drafts.</p>
          <div className="mt-5 flex flex-wrap gap-4">
            <Link className="inline-flex min-h-11 items-center rounded-control bg-primary px-4 font-semibold text-ink hover:bg-amber-300" href="/tools/review-reply-generator">Try the free tool</Link>
            <Link className="inline-flex min-h-11 items-center rounded-control border border-white/30 px-4 font-semibold hover:bg-white/10" href="/pricing">Compare plans</Link>
          </div>
        </aside>
      </article>
    </main>
  );
}
