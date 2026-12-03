"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Button, Card, Input, Label } from "@/components/ui";

const plans = [
  {
    name: "Free",
    description: "A simple start for one location.",
    monthly: "$0",
    yearly: "$0",
    cadence: "forever",
    features: ["1 location", "5 reply drafts each month", "Paste-in review workflow", "Owner approval before use"],
  },
  {
    name: "Pro",
    description: "For a team that replies every week.",
    monthly: "$19",
    yearly: "$190",
    cadence: "per location / month",
    features: ["Unlimited reply drafts", "Train your business tone", "Monthly topic report", "Team access"],
  },
  {
    name: "Multi",
    description: "One view for several locations.",
    monthly: "$49",
    yearly: "$49",
    cadence: "per month, billed monthly",
    features: ["Up to 5 locations", "Unlimited reply drafts", "Shared review inbox", "Location-level insights"],
  },
];

export function PricingPlans() {
  const router = useRouter();
  const [yearly, setYearly] = useState(false);
  const [proQuantity, setProQuantity] = useState(1);
  const [loadingPlan, setLoadingPlan] = useState("");
  const [error, setError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);

  async function choosePlan(plan: "pro" | "multi") {
    setError("");
    setNeedsLogin(false);
    setLoadingPlan(plan);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          interval: plan === "pro" && yearly ? "yearly" : "monthly",
          quantity: plan === "pro" ? proQuantity : 1,
        }),
      });
      const result = await response.json() as { url?: string; error?: string; code?: string };
      if (response.status === 401) {
        setNeedsLogin(true);
        throw new Error("Log in to continue to secure checkout.");
      }
      if (response.status === 409 && result.code === "subscription_exists") {
        router.push("/settings/billing");
        return;
      }
      if (!response.ok || !result.url) throw new Error(result.error || "We couldn’t start checkout. Try again.");
      window.location.assign(result.url);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "We couldn’t start checkout. Try again.");
    } finally {
      setLoadingPlan("");
    }
  }

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-center gap-4">
        <p className="text-sm font-medium text-muted">Pay monthly or save with annual Pro billing</p>
        <div aria-label="Billing period" className="inline-flex rounded-control border border-border bg-background p-1">
          <button aria-pressed={!yearly} className={`min-h-11 rounded-md px-3 text-sm font-medium ${!yearly ? "bg-ink text-white dark:bg-white dark:text-ink" : "text-muted"}`} onClick={() => setYearly(false)} type="button">Monthly</button>
          <button aria-pressed={yearly} className={`min-h-11 rounded-md px-3 text-sm font-medium ${yearly ? "bg-ink text-white dark:bg-white dark:text-ink" : "text-muted"}`} onClick={() => setYearly(true)} type="button">Yearly</button>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => (
          <Card className={`relative flex flex-col p-6 sm:p-7 ${plan.name === "Pro" ? "border-primary ring-1 ring-primary" : ""}`} key={plan.name}>
            <h3 className="text-lg font-semibold">{plan.name}</h3>
            <p className="mt-2 min-h-10 text-sm leading-6 text-muted">{plan.description}</p>
            <div className="mt-6">
              <span className="font-display text-4xl font-semibold tracking-tight">{yearly ? plan.yearly : plan.monthly}</span>
              <span className="ml-2 text-sm text-muted">{plan.name === "Pro" && yearly ? "per year" : plan.cadence}</span>
              {plan.name === "Pro" && yearly && <p className="mt-2 text-sm text-muted">Equivalent to $15.83 per location each month.</p>}
              {plan.name === "Multi" && yearly && <p className="mt-2 text-sm text-muted">Multi is charged monthly, even when annual billing is selected for Pro.</p>}
            </div>
            {plan.name === "Pro" && (
              <div className="mt-4 max-w-48 space-y-2">
                <Label htmlFor="pro-location-quantity">Pro locations</Label>
                <Input id="pro-location-quantity" max={25} min={1} onChange={(event) => setProQuantity(Math.min(25, Math.max(1, Number(event.target.value) || 1)))} type="number" value={proQuantity} />
                <p className="text-xs text-muted">Billed {yearly ? "annually" : "monthly"} for each location.</p>
              </div>
            )}
            <ul className="my-7 flex-1 space-y-3">
              {plan.features.map((feature) => (
                <li className="flex gap-3 text-sm text-foreground" key={feature}>
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            {plan.name === "Free" ? (
              <Link className="inline-flex min-h-11 w-full items-center justify-center rounded-control border border-border bg-background px-5 text-sm font-semibold text-foreground hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2" href="/signup">Get started</Link>
            ) : (
              <Button className="w-full" disabled={loadingPlan !== ""} onClick={() => void choosePlan(plan.name === "Pro" ? "pro" : "multi")} type="button" variant={plan.name === "Pro" ? "primary" : "outline"}>
                {loadingPlan === plan.name.toLowerCase() && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
                Choose {plan.name}
              </Button>
            )}
          </Card>
        ))}
      </div>
      {error && <div className="mx-auto mt-6 max-w-xl rounded-control border border-danger/30 bg-danger/5 p-3 text-center text-sm text-danger" role="alert">{error}{needsLogin && <> <Link className="font-semibold underline" href="/login?next=%2Fpricing">Log in</Link></>}</div>}
      <p className="mt-5 text-center text-sm text-muted">No card is needed for the free plan. Prices are in US dollars. Google publishing is not connected while approval is pending.</p>
    </div>
  );
}
