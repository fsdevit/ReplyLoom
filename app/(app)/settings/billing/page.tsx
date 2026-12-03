import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { redirect } from "next/navigation";
import { ManageBillingButton } from "@/components/app/manage-billing-button";
import { Card } from "@/components/ui";
import { getPlan } from "@/lib/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Billing", robots: { index: false, follow: false } };

export default async function BillingPage({ searchParams }: { searchParams?: Promise<{ checkout?: string }> }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const plan = await getPlan(user.id);
  const query = await searchParams;
  const renewalDate = plan.currentPeriodEnd && Number.isFinite(Date.parse(plan.currentPeriodEnd))
    ? format(new Date(plan.currentPeriodEnd), "MMMM d, yyyy")
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Billing</h1>
        <p className="mt-2 text-muted">Review your plan, renewal date, and payment settings.</p>
      </header>
      {query?.checkout === "success" && (
        <p className="rounded-control border border-success/30 bg-success/5 p-4 text-sm text-success" role="status">
          Thanks. Stripe is confirming your subscription. Refresh this page in a moment if your plan has not updated yet.
        </p>
      )}
      <Card className="p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-muted">Current plan</p>
            <h2 className="mt-2 font-display text-3xl font-semibold capitalize">{plan.plan}</h2>
            <p className="mt-2 text-sm text-muted">
              {plan.plan === "free"
                ? "One location and five reply drafts each month."
                : plan.plan === "pro"
                  ? `Unlimited reply drafts and ${plan.locationLimit} subscribed location${plan.locationLimit === 1 ? "" : "s"}.`
                  : "Unlimited reply drafts and up to five locations."}
            </p>
          </div>
          {plan.stripeCustomerId
            ? <ManageBillingButton />
            : <Link className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/pricing">Upgrade plan</Link>}
        </div>
        {renewalDate && (
          <p className="mt-6 border-t border-border pt-5 text-sm text-muted">
            {plan.status === "past_due"
              ? "Payment needs attention. Current access period ends"
              : plan.cancelAtPeriodEnd ? "Subscription ends" : "Next renewal"}: <span className="font-medium text-foreground">{renewalDate}</span>
          </p>
        )}
        {plan.status === "past_due" && (
          <p className="mt-4 rounded-control border border-warning/30 bg-warning/10 p-3 text-sm text-foreground">
            We couldn’t process your latest payment. Update your payment method to keep your subscription active.
          </p>
        )}
      </Card>
      <section>
        <h2 className="font-display text-xl font-semibold">Plan features</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          <li className="rounded-control border border-border bg-background p-4 text-sm">Location limit: {plan.locationLimit}</li>
          <li className="rounded-control border border-border bg-background p-4 text-sm">Replies per month: {plan.repliesPerMonth ?? "Unlimited"}</li>
          <li className="rounded-control border border-border bg-background p-4 text-sm">Tone training: {plan.toneTraining ? "Included" : "Not included"}</li>
          <li className="rounded-control border border-border bg-background p-4 text-sm">Monthly report: {plan.monthlyReport ? "Included" : "Not included"}</li>
          <li className="rounded-control border border-border bg-background p-4 text-sm">Team access: {plan.team ? "Included" : "Not included"}</li>
        </ul>
      </section>
    </div>
  );
}
