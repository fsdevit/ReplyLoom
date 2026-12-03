"use client";

import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-red-700 dark:text-red-300">Something went wrong</p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">We couldn’t load this page</h1>
        <p className="mt-4 max-w-lg leading-7 text-muted">Try again. If the problem continues, contact us and tell us what you were trying to do.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button className="min-h-11 rounded-control bg-primary px-5 font-semibold text-ink hover:bg-primary-dark hover:text-white" onClick={reset} type="button">Try again</button>
          <a className="inline-flex min-h-11 items-center rounded-control border border-border px-5 font-semibold hover:bg-surface" href="/contact">Contact us</a>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
