import type { Metadata } from "next";
import { ReviewInbox, type InboxReview } from "@/components/app/review-inbox";
import { loadInboxPage } from "@/lib/reviews/inbox-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inbox", robots: { index: false, follow: false } };

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ import?: string }>;
}) {
  const { import: importParam } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <InboxLoadError />;

  const [{ data: locations, error: locationsError }, { data: businesses }, { data: profile }, counts, initialPage] = await Promise.all([
    supabase.from("locations").select("id, name, business_id").order("created_at"),
    supabase.from("businesses").select("id").eq("owner_id", user.id),
    supabase.from("profiles").select("notification_preferences").eq("id", user.id).maybeSingle(),
    Promise.all((["needs_reply", "replied", "flagged"] as const).map(async (status) => {
      const { count, error } = await supabase.from("reviews").select("id", { count: "exact", head: true }).eq("status", status);
      if (error) throw error;
      return count ?? 0;
    })),
    loadInboxPage(supabase, "needs_reply", 0),
  ]);
  if (locationsError) return <InboxLoadError />;

  const ownedBusinessIds = new Set((businesses ?? []).map((business) => business.id));
  const preferences = profile?.notification_preferences && typeof profile.notification_preferences === "object" && !Array.isArray(profile.notification_preferences)
    ? profile.notification_preferences as Record<string, unknown>
    : {};
  const importLocations = (locations ?? [])
    .filter((location) => ownedBusinessIds.has(location.business_id))
    .map(({ id, name }) => ({ id, name }));

  return (
    <ReviewInbox
      canImport={importLocations.length > 0}
      initialImportOpen={importParam === "1"}
      importLocations={importLocations}
      initialReviews={initialPage.reviews as InboxReview[]}
      counts={{ needs_reply: counts[0], replied: counts[1], flagged: counts[2] }}
      initialHasMore={initialPage.hasMore}
      urgentAlertsEnabled={preferences.urgent_alerts !== false}
    />
  );
}

function InboxLoadError() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-display text-3xl font-semibold">Review inbox</h1>
      <p role="alert" className="mt-4 rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger">We couldn’t load your reviews. Check that the database migration has been applied, then refresh this page.</p>
    </div>
  );
}
