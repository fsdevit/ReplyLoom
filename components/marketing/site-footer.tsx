"use client";

import Link from "next/link";
import { Brand } from "@/components/shared/brand";

const productLinks = [
  { href: "/about", label: "About" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/industries", label: "Industries" },
  { href: "/pricing", label: "Pricing" },
  { href: "/resources", label: "Resources" },
  { href: "/blog", label: "Guides" },
  { href: "/faq", label: "FAQ" },
];
const legalLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/cookies", label: "Cookies" },
  { href: "/refunds", label: "Refunds" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <Brand />
            <p className="mt-4 text-sm leading-6 text-muted">Every review answered. In your voice.</p>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Product</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {productLinks.map((link) => <li key={link.href}><Link className="hover:text-foreground" href={link.href}>{link.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Legal</h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {legalLinks.map((link) => <li key={link.href}><Link className="hover:text-foreground" href={link.href}>{link.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold">Get in touch</h2>
            <Link className="mt-4 inline-block text-sm text-muted hover:text-foreground" href="/contact">Contact us</Link>
          </div>
        </div>
        <div className="mt-10 border-t border-border pt-6 text-sm text-muted">
          © {new Date().getFullYear()} ReplyMosaic. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
