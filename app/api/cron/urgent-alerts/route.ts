import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthorizedCronRequest } from "@/lib/cron";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { sendUrgentReviewEmail } from "@/lib/resend";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type PreferenceProfile = { id: string; email: string; full_name: string; notification_preferences: unknown };

function alertsEnabled(value: unknown) {
  const parsed = z.object({ urgent_alerts: z.boolean().optional() }).passthrough().safeParse(value);
  return !parsed.success || parsed.data.urgent_alerts !== false;
}

export async function GET(request: Request) {
  let env;
  try {
    env = getServerEnv();
    if (!env.CRON_SECRET) {
      return NextResponse.json({ error: "The scheduled alert job is not configured." }, { status: 503 });
    }
    if (!isAuthorizedCronRequest(request)) {
      return NextResponse.json({ error: "This scheduled job requires valid authorization." }, { status: 401 });
    }
    const limit = await checkRateLimit(rateLimitKey("cron-urgent-alerts", requestIp(request)), { limit: 3, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "This alert job has run too many times recently." }, { status: 429 });

    const admin = createSupabaseAdminClient();
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: reviews, error: reviewsError } = await admin
      .from("reviews")
      .select("id, location_id, author, rating")
      .eq("urgency", "high")
      .gte("created_at", since);
    if (reviewsError) throw reviewsError;
    if (!reviews?.length) return NextResponse.json({ sent: 0, skipped: 0 });

    const locationIds = [...new Set(reviews.map((review) => review.location_id))];
    const { data: locations, error: locationsError } = await admin
      .from("locations")
      .select("id, name, business_id")
      .in("id", locationIds);
    if (locationsError) throw locationsError;
    const locationById = new Map((locations ?? []).map((location) => [location.id, location]));
    const businessIds = [...new Set((locations ?? []).map((location) => location.business_id))];
    const { data: businesses, error: businessesError } = await admin
      .from("businesses")
      .select("id, owner_id, name")
      .in("id", businessIds);
    if (businessesError) throw businessesError;
    const ownerIds = [...new Set((businesses ?? []).map((business) => business.owner_id))];
    const { data: managers, error: managersError } = await admin
      .from("team_members")
      .select("business_id, user_id")
      .in("business_id", businessIds)
      .eq("role", "manager")
      .eq("status", "active")
      .not("user_id", "is", null);
    if (managersError) throw managersError;
    const recipientIds = [...new Set([...ownerIds, ...(managers ?? []).map((manager) => manager.user_id).filter((id): id is string => Boolean(id))])];
    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id, email, full_name, notification_preferences")
      .in("id", recipientIds);
    if (profilesError) throw profilesError;
    const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile as PreferenceProfile]));
    const managersByBusiness = new Map<string, string[]>();
    for (const manager of managers ?? []) {
      if (!manager.user_id) continue;
      const current = managersByBusiness.get(manager.business_id) ?? [];
      current.push(manager.user_id);
      managersByBusiness.set(manager.business_id, current);
    }

    let sent = 0;
    let skipped = 0;
    const errors: string[] = [];
    for (const business of businesses ?? []) {
      const businessReviews = reviews.filter((review) => locationById.get(review.location_id)?.business_id === business.id);
      if (!businessReviews.length) continue;
      const recipients = [...new Set([business.owner_id, ...(managersByBusiness.get(business.id) ?? [])])];
      for (const recipientId of recipients) {
        const profile = profileById.get(recipientId);
        if (!profile?.email || !alertsEnabled(profile.notification_preferences)) continue;
        const { data: reserved, error: reserveError } = await admin
          .from("alerts")
          .upsert(
            businessReviews.map((review) => ({ location_id: review.location_id, review_id: review.id, recipient_user_id: recipientId, type: "urgent_review" })),
            { onConflict: "review_id,recipient_user_id,type", ignoreDuplicates: true },
          )
          .select("review_id");
        if (reserveError) throw reserveError;
        const newlyReservedIds = (reserved ?? []).map((row) => row.review_id);
        if (!newlyReservedIds.length) {
          skipped += businessReviews.length;
          continue;
        }
        try {
          await sendUrgentReviewEmail({
            userId: recipientId,
            to: profile.email,
            businessName: business.name,
            reviews: businessReviews.filter((review) => newlyReservedIds.includes(review.id)).map((review) => ({
              id: review.id,
              author: review.author,
              rating: review.rating,
              locationName: locationById.get(review.location_id)?.name ?? "Your location",
            })),
          });
          const { error: sentError } = await admin
            .from("alerts")
            .update({ sent_at: new Date().toISOString() })
            .eq("recipient_user_id", recipientId)
            .eq("type", "urgent_review")
            .in("review_id", newlyReservedIds);
          if (sentError) throw sentError;
          sent += 1;
        } catch {
          const { error: releaseError } = await admin.from("alerts").delete()
            .eq("recipient_user_id", recipientId)
            .eq("type", "urgent_review")
            .is("sent_at", null)
            .in("review_id", newlyReservedIds);
          errors.push("An urgent review alert could not be delivered.");
          if (releaseError) errors.push("An unsent alert reservation could not be released.");
        }
      }
    }
    return NextResponse.json({ sent, skipped, errors: errors.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "The urgent review alert job could not finish. Check its server configuration and try again." },
      { status: message.includes("not configured") ? 503 : 500 },
    );
  }
}
