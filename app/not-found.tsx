import Link from "next/link";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto flex w-full flex-1 max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">404 · Page not found</p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight sm:text-5xl">This page isn’t here</h1>
        <p className="mt-4 max-w-lg leading-7 text-muted">The link may be out of date, or the page may have moved. Head back to the home page and try again.</p>
        <Link className="mt-7 inline-flex min-h-11 items-center rounded-control bg-primary px-5 font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/">Go to the home page</Link>
      </main>
      <SiteFooter />
    </div>
  );
}
