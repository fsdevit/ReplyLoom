import type { Metadata } from "next";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plans";
import { LocationCreateForm } from "@/components/app/location-create-form";

export const metadata: Metadata = { title: "Locations", robots: { index: false, follow: false } };

export default async function LocationsPage() {
  const supabase = await createSupabaseServerClient();
  const [{ data: { user } }, { data: locations, error }, { data: businesses, error: businessError }] = await Promise.all([
    supabase.auth.getUser(),
    supabase
    .from("locations")
    .select("id, name, address, google_connection_status")
    .order("created_at"),
    supabase.from("businesses").select("id, owner_id").order("created_at"),
  ]);
  const isOwner = Boolean(user && businesses?.some((business) => business.owner_id === user.id));
  const plan = user && isOwner ? await getPlan(user.id) : null;

  return (
    <div className="mx-auto max-w-4xl">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Locations</h1>
        <p className="mt-2 text-muted">Manage review activity for each of your business locations.</p>
      </header>
      {error || businessError ? (
        <p role="alert" className="mt-8 rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger">We couldn’t load your locations. Refresh the page or check the database setup.</p>
      ) : (locations ?? []).length === 0 && !(businesses ?? []).length ? (
        <section className="mt-8 rounded-card border border-dashed border-border bg-background px-6 py-14 text-center">
          <Building2 aria-hidden="true" className="mx-auto size-9 text-muted" />
          <h2 className="mt-4 font-display text-xl font-semibold">No locations yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">Your locations will appear here after you set up your business workspace.</p>
          <Link className="mt-6 inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" href="/onboarding">Set up your workspace</Link>
        </section>
      ) : (locations ?? []).length > 0 ? (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {(locations ?? []).map((location) => (
            <li className="rounded-card border border-border bg-background p-5 shadow-soft" key={location.id}>
              <h2 className="font-display text-lg font-semibold"><Link className="hover:underline" href={`/locations/${location.id}`}>{location.name}</Link></h2>
              <p className="mt-1 text-sm text-muted">{location.address || "No address added"}</p>
              <p className="mt-4 text-xs font-medium text-muted">Google connection: {location.google_connection_status === "connected" ? "Connected" : "Not connected"}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {!error && !businessError && !businesses?.length && (
        <section className="mt-8 rounded-card border border-dashed border-border bg-background px-6 py-8 text-center">
          <p className="text-sm text-muted">Set up your business before adding another location.</p>
          <Link className="mt-4 inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" href="/onboarding">Set up your workspace</Link>
        </section>
      )}
      {!error && !businessError && isOwner && plan && (
        (locations ?? []).length < plan.locationLimit
          ? <LocationCreateForm />
          : <section className="mt-8 rounded-card border border-primary/30 bg-primary/5 p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold">You’ve reached your location limit</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Your {plan.plan} plan includes {plan.locationLimit} location{plan.locationLimit === 1 ? "" : "s"}. Upgrade to add another location.</p>
            <Link className="mt-4 inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/pricing">View plans</Link>
          </section>
      )}
      {!error && !businessError && !isOwner && businesses?.length ? (
        <p className="mt-8 rounded-card border border-border bg-background p-4 text-sm text-muted">Ask the business owner to add or remove locations.</p>
      ) : null}
    </div>
  );
}
