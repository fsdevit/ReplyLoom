import Link from "next/link";
import { ArrowRight, Inbox, Sparkles } from "lucide-react";
import { Card } from "@/components/ui";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plans";
import { redirect } from "next/navigation";

export const metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const currentMonth = `${new Date().toISOString().slice(0, 7)}-01`;
  const [plan, { data: usage }, { count: locationCount, error: locationError }] = await Promise.all([
    getPlan(user.id),
    supabase.from("usage").select("replies_generated").eq("period", currentMonth).maybeSingle(),
    supabase.from("locations").select("id", { count: "exact", head: true }),
  ]);
  const replyLimit = plan.repliesPerMonth;
  const generated = usage?.replies_generated ?? 0;
  const progress = replyLimit ? Math.min(100, (generated / replyLimit) * 100) : 0;

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-primary-dark dark:text-amber-300">Your workspace</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Good to see you</h1>
        <p className="mt-2 text-muted">Your review workspace is ready when you are.</p>
      </header>

      <section aria-label="Monthly reply usage" className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted">Reply drafts this month</p>
              <p className="mt-2 font-display text-3xl font-semibold">
                {generated}{replyLimit ? <span className="text-lg text-muted"> / {replyLimit}</span> : <span className="text-sm text-muted"> generated</span>}
              </p>
            </div>
            <Sparkles aria-hidden="true" className="size-5 text-primary-dark dark:text-amber-300" />
          </div>
          {replyLimit && <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label="Monthly reply drafts used" aria-valuenow={generated} aria-valuemin={0} aria-valuemax={replyLimit}><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress}%` }} /></div>}
          <p className="mt-3 text-sm text-muted">{replyLimit ? `${replyLimit - Math.min(generated, replyLimit)} free drafts left this month` : "Unlimited drafts on your current plan"}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Locations</p>
          {locationError ? (
            <p className="mt-3 text-sm text-danger">We couldn’t load your locations. Refresh the page or check that the database migration has been applied.</p>
          ) : (
            <>
              <p className="mt-2 font-display text-3xl font-semibold">{locationCount ?? 0}</p>
              <p className="mt-3 text-sm text-muted">Your plan includes up to {plan.locationLimit} location{plan.locationLimit === 1 ? "" : "s"}.</p>
            </>
          )}
        </Card>
      </section>

      <Card className="overflow-hidden">
        <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div className="flex gap-4">
            <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-dark dark:text-amber-300"><Inbox className="size-6" /></span>
            <div>
              <h2 className="font-display text-xl font-semibold">Your review inbox is ready</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Set up your business and location, then add reviews to start building reply drafts.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 sm:justify-end">
            <Link className="inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/onboarding">Set up your workspace <ArrowRight aria-hidden="true" className="size-4" /></Link>
            <Link className="inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" href="/inbox">Open your inbox</Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
