import { NextResponse } from "next/server";
import { startOfWeek, subDays, format } from "date-fns";
import { z } from "zod";
import { isAuthorizedCronRequest } from "@/lib/cron";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { sendUnansweredReviewReminderEmail } from "@/lib/resend";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const reminderPreferenceSchema = z.object({
  unanswered_reminders: z.boolean().optional(),
}).passthrough();

function remindersEnabled(value: unknown) {
  const parsed = reminderPreferenceSchema.safeParse(value);
  return !parsed.success || parsed.data.unanswered_reminders !== false;
}

export async function GET(request: Request) {
  try {
    const env = getServerEnv();
    if (!env.CRON_SECRET) {
      return NextResponse.json({ error: "The scheduled reminder job is not configured." }, { status: 503 });
    }
    if (!isAuthorizedCronRequest(request)) {
      return NextResponse.json({ error: "This scheduled job requires valid authorization." }, { status: 401 });
    }
    const limit = await checkRateLimit(rateLimitKey("cron-unanswered-reminders", requestIp(request)), { limit: 3, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "This reminder job has run too many times recently." }, { status: 429 });

    const admin = createSupabaseAdminClient();
    const cutoff = subDays(new Date(), 7).toISOString();
    const reviews: { id: string; location_id: string }[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data: batch, error } = await admin.from("reviews")
        .select("id, location_id")
        .eq("status", "needs_reply")
        .lte("created_at", cutoff)
        .order("created_at")
        .range(offset, offset + 999);
      if (error) throw error;
      reviews.push(...(batch ?? []));
      if (!batch || batch.length < 1000) break;
    }
    if (reviews.length === 0) return NextResponse.json({ sent: 0, skipped: 0, errors: 0 });

    const locationIds = [...new Set(reviews.map((review) => review.location_id))];
    const { data: locations, error: locationsError } = await admin
      .from("locations")
      .select("id, business_id")
      .in("id", locationIds);
    if (locationsError) throw locationsError;
    const businessIds = [...new Set((locations ?? []).map((location) => location.business_id))];
    const { data: businesses, error: businessesError } = await admin
      .from("businesses")
      .select("id, owner_id")
      .in("id", businessIds);
    if (businessesError) throw businessesError;
    const ownerIds = [...new Set((businesses ?? []).map((business) => business.owner_id))];
    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id, email, notification_preferences")
      .in("id", ownerIds);
    if (profilesError) throw profilesError;

    const locationToBusiness = new Map((locations ?? []).map((location) => [location.id, location.business_id]));
    const businessToOwner = new Map((businesses ?? []).map((business) => [business.id, business.owner_id]));
    const reviewsByOwner = new Map<string, number>();
    for (const review of reviews) {
      const businessId = locationToBusiness.get(review.location_id);
      const ownerId = businessId ? businessToOwner.get(businessId) : undefined;
      if (ownerId) reviewsByOwner.set(ownerId, (reviewsByOwner.get(ownerId) ?? 0) + 1);
    }
    const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const weekOf = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
    const weekKey = weekOf;
    let sent = 0;
    let skipped = 0;
    let errors = 0;

    for (const [userId, reviewCount] of reviewsByOwner) {
      const profile = profilesById.get(userId);
      if (!profile?.email || !remindersEnabled(profile.notification_preferences)) {
        skipped += 1;
        continue;
      }
      const { data: claim, error: claimError } = await admin
        .from("unanswered_review_reminder_runs")
        .upsert({ user_id: userId, week_of: weekOf, review_count: reviewCount }, {
          onConflict: "user_id,week_of",
          ignoreDuplicates: true,
        })
        .select("user_id")
        .maybeSingle();
      if (claimError) throw claimError;
      if (!claim) {
        skipped += 1;
        continue;
      }
      try {
        const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
        await sendUnansweredReviewReminderEmail({
          userId,
          to: profile.email,
          reviewCount,
          inboxUrl: `${siteUrl}/inbox`,
          weekKey,
        });
        const { error: updateError } = await admin
          .from("unanswered_review_reminder_runs")
          .update({ status: "sent", sent_at: new Date().toISOString() })
          .eq("user_id", userId)
          .eq("week_of", weekOf);
        if (updateError) throw updateError;
        sent += 1;
      } catch {
        const { error: deleteError } = await admin
          .from("unanswered_review_reminder_runs")
          .delete()
          .eq("user_id", userId)
          .eq("week_of", weekOf);
        if (deleteError) errors += 1;
        errors += 1;
      }
    }
    return NextResponse.json({ sent, skipped, errors });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({
      error: message.includes("not configured")
        ? message
        : "The unanswered-review reminder job could not finish. Check its server configuration and try again.",
    }, { status: message.includes("not configured") ? 503 : 500 });
  }
}
