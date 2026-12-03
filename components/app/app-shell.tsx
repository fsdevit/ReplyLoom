"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, Building2, Inbox, LogOut, Menu, Settings, Users, X } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/insights", label: "Insights", icon: BarChart3 },
  { href: "/locations", label: "Locations", icon: Building2 },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  children,
  email,
  fullName,
  role,
}: {
  children: React.ReactNode;
  email: string;
  fullName: string;
  role: "owner" | "manager";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const displayName = fullName.trim() || email;
  const visibleNavigation = role === "manager"
    ? navigation.filter(({ label }) => label !== "Team" && label !== "Settings")
    : navigation;

  async function signOut() {
    setSignOutError("");
    const { error } = await createSupabaseBrowserClient().auth.signOut();
    if (error) {
      setSignOutError("We couldn’t log you out. Check your connection and try again.");
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  function links(mobile = false) {
    return visibleNavigation.map(({ href, label, icon: Icon }) => (
      <Link
        aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors",
          pathname === href || pathname.startsWith(`${href}/`)
            ? "bg-primary/15 text-foreground"
            : "text-muted hover:bg-surface hover:text-foreground",
        )}
        href={href}
        key={href}
        onClick={() => mobile && setMenuOpen(false)}
      >
        <Icon aria-hidden="true" className="size-4" />
        {label}
      </Link>
    ));
  }

  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-background px-4 py-6 lg:block">
        <Brand href="/dashboard" />
        <nav aria-label="Workspace navigation" className="mt-9 space-y-1">{links()}</nav>
        <div className="absolute inset-x-4 bottom-5 border-t border-border pt-4">
          <p className="truncate px-3 text-xs text-muted" title={displayName}>{displayName}</p>
          <button type="button" onClick={signOut} className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-sm font-medium text-muted hover:bg-surface hover:text-foreground">
            <LogOut aria-hidden="true" className="size-4" /> Log out
          </button>
          {signOutError && <p role="alert" className="px-3 text-xs text-danger">{signOutError}</p>}
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Open workspace menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)} className="inline-flex size-11 items-center justify-center rounded-control hover:bg-surface lg:hidden">
              {menuOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
            </button>
            <span className="max-w-[48vw] truncate text-sm font-medium text-muted lg:hidden">{displayName}</span>
            <span className="hidden text-sm font-medium text-muted lg:block">{displayName}</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={signOut} className="hidden min-h-11 items-center gap-2 rounded-control px-3 text-sm font-medium text-muted hover:bg-surface hover:text-foreground sm:inline-flex">
              <LogOut aria-hidden="true" className="size-4" /> Log out
            </button>
          </div>
        </header>
        {menuOpen && (
          <nav aria-label="Mobile workspace navigation" className="fixed inset-x-0 top-16 z-20 border-b border-border bg-background p-4 shadow-soft lg:hidden">
            <div className="space-y-1">{links(true)}</div>
            <button type="button" onClick={signOut} className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-sm font-medium text-muted hover:bg-surface hover:text-foreground">
              <LogOut aria-hidden="true" className="size-4" /> Log out
            </button>
            {signOutError && <p role="alert" className="mt-3 text-sm text-danger">{signOutError}</p>}
          </nav>
        )}
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          {children}
        </main>
        <footer className="border-t border-border bg-background px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs text-muted">
            <p>© {new Date().getFullYear()} ReplyMosaic. Review every reply before posting.</p>
            <nav aria-label="Workspace footer" className="flex flex-wrap gap-x-4 gap-y-2">
              <Link className="hover:text-foreground" href="/privacy">Privacy</Link>
              <Link className="hover:text-foreground" href="/terms">Terms</Link>
              <Link className="hover:text-foreground" href="/contact">Contact</Link>
            </nav>
          </div>
        </footer>
        <nav aria-label="Main mobile navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-background px-2 pb-[env(safe-area-inset-bottom)] pt-1 lg:hidden">
          {visibleNavigation.filter(({ label }) => label !== "Team").map(({ href, label, icon: Icon }) => (
            <Link aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium", pathname === href || pathname.startsWith(`${href}/`) ? "text-primary-dark dark:text-amber-300" : "text-muted")} href={href} key={href}>
              <Icon aria-hidden="true" className="size-5" />{label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
