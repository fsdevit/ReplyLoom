import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, QrCode } from "lucide-react";
import { GoogleConnectionCard } from "@/components/app/google-connection-card";
import { isGoogleReviewUrl } from "@/lib/reviews/google-review-url";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Location", robots: { index: false, follow: false } };

export default async function LocationDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ google?: string }>;
}) {
  const [{ id }, { google }] = await Promise.all([params, searchParams]);
  const supabase = await createSupabaseServerClient();
  const { data: location, error } = await supabase
    .from("locations")
    .select("id, name, address, google_review_url, google_connection_status, business_id")
    .eq("id", id)
    .maybeSingle();
  if (error || !location) notFound();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  const { data: businesses } = await supabase.from("businesses").select("id, name, owner_id").order("created_at");
  const business = (businesses ?? []).find((item) => item.id === location.business_id);
  if (!business) notFound();
  const isOwner = business.owner_id === user.id;
  const canGoogleLink = isGoogleBusinessEnabled();
  const { data: profile } = await supabase.from("profiles").select("notification_preferences").eq("id", user.id).maybeSingle();
  const profilePreferences = profile?.notification_preferences && typeof profile.notification_preferences === "object" && !Array.isArray(profile.notification_preferences)
    ? profile.notification_preferences as Record<string, unknown>
    : {};

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-foreground" href="/locations"><ArrowLeft aria-hidden="true" className="size-4" />Back to locations</Link>
      <header>
        <p className="text-sm font-semibold text-primary-dark dark:text-amber-300">{business.name}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">{location.name}</h1>
        <p className="mt-2 text-muted">{location.address || "No address added"}</p>
      </header>
      <section className="rounded-card border border-border bg-background p-5 shadow-soft">
        <h2 className="font-display text-xl font-semibold">Review QR code</h2>
        {isGoogleReviewUrl(location.google_review_url) ? (
          <>
            <p className="mt-2 text-sm leading-6 text-muted">Print a counter card so customers can scan and open your Google review link.</p>
            <Link className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" href={`/locations/${location.id}/qr`}><QrCode aria-hidden="true" className="size-4" />Open QR tool</Link>
          </>
        ) : <p className="mt-2 text-sm leading-6 text-muted">Add a valid Google review link during workspace setup to create a QR code.</p>}
      </section>
      <GoogleConnectionCard
        enabled={canGoogleLink}
        isOwner={isOwner}
        businessId={business.id}
        locationId={location.id}
        status={location.google_connection_status}
        interested={profilePreferences.google_updates === true}
        connectionResult={google}
      />
    </div>
  );
}
