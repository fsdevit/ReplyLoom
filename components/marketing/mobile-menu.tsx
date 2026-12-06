"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const links = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/industries", label: "Industries" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/resources", label: "Resources" },
];

export function MobileMenu() {
  return (
    <Sheet>
      <SheetTrigger aria-label="Open navigation menu" className="grid size-11 place-items-center rounded-control text-foreground hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <Menu aria-hidden="true" className="size-5" />
      </SheetTrigger>
      <SheetContent aria-label="Navigation menu">
        <div className="mb-9 mt-1"><Brand /></div>
        <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
          {links.map((link) => (
            <SheetClose asChild key={link.href}>
              <Link className="rounded-control px-3 py-3 font-medium hover:bg-surface" href={link.href}>{link.label}</Link>
            </SheetClose>
          ))}
          <SheetClose asChild><Link className="rounded-control px-3 py-3 font-medium hover:bg-surface" href="/login">Log in</Link></SheetClose>
          <SheetClose asChild>
            <Link className="mt-2 inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/#demo">Try it on a review</Link>
          </SheetClose>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
