import { NextResponse } from "next/server";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function failed(error: { message: string } | null) {
  return Boolean(error);
}

export async function GET(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("account-export-ip", requestIp(request)), { limit: 10, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json(
        { error: "You’ve requested several exports recently. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfter) } },
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Log in to export your data." }, { status: 401 });

    const limit = await checkRateLimit(rateLimitKey(`account-export:${user.id}`, requestIp(request)), { limit: 3, window: "1 h" });
    if (!limit.success) {
      return NextResponse.json(
        { error: "You’ve requested several exports recently. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }

    const [profile, plan, usage, ownedBusinesses, memberships] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("plans_state").select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from("usage").select("*").eq("user_id", user.id),
      supabase.from("businesses").select("*").eq("owner_id", user.id),
      supabase.from("team_members").select("business_id").eq("user_id", user.id).eq("status", "active"),
    ]);

    const firstError = [profile.error, plan.error, usage.error, ownedBusinesses.error, memberships.error].find(Boolean);
    if (firstError) throw firstError;
    const businessIds = [...new Set([
      ...(ownedBusinesses.data ?? []).map((business) => business.id),
      ...(memberships.data ?? []).map((membership) => membership.business_id),
    ])];
    const businesses = businessIds.length
      ? await supabase.from("businesses").select("*").in("id", businessIds)
      : { data: [], error: null };
    if (failed(businesses.error)) throw businesses.error;

    const locations = businessIds.length
      ? await supabase.from("locations").select("*").in("business_id", businessIds)
      : { data: [], error: null };
    if (failed(locations.error)) throw locations.error;
    const locationIds = (locations.data ?? []).map((location) => location.id);
    const reviews = locationIds.length
      ? await supabase.from("reviews").select("*").in("location_id", locationIds)
      : { data: [], error: null };
    if (failed(reviews.error)) throw reviews.error;
    const reviewIds = (reviews.data ?? []).map((review) => review.id);

    const [toneProfiles, reviewTopics, replyDrafts, alerts, reports, teamMembers] = await Promise.all([
      businessIds.length ? supabase.from("tone_profiles").select("*").in("business_id", businessIds) : Promise.resolve({ data: [], error: null }),
      reviewIds.length ? supabase.from("review_topics").select("*").in("review_id", reviewIds) : Promise.resolve({ data: [], error: null }),
      reviewIds.length ? supabase.from("reply_drafts").select("*").in("review_id", reviewIds) : Promise.resolve({ data: [], error: null }),
      locationIds.length ? supabase.from("alerts").select("*").in("location_id", locationIds) : Promise.resolve({ data: [], error: null }),
      locationIds.length ? supabase.from("reports").select("*").in("location_id", locationIds) : Promise.resolve({ data: [], error: null }),
      businessIds.length ? supabase.from("team_members").select("*").in("business_id", businessIds) : Promise.resolve({ data: [], error: null }),
    ]);
    const dependentError = [toneProfiles.error, reviewTopics.error, replyDrafts.error, alerts.error, reports.error, teamMembers.error].find(Boolean);
    if (dependentError) throw dependentError;

    const payload = {
      exported_at: new Date().toISOString(),
      account: { id: user.id, email: user.email ?? null, created_at: user.created_at },
      profile: profile.data,
      plan: plan.data,
      usage: usage.data,
      businesses: businesses.data,
      locations: locations.data,
      tone_profiles: toneProfiles.data,
      reviews: reviews.data,
      review_topics: reviewTopics.data,
      reply_drafts: replyDrafts.data,
      alerts: alerts.data,
      reports: reports.data,
      team_members: teamMembers.data,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="replymosaic-account-export.json"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const isSetupError = message.includes("not configured");
    return NextResponse.json(
      { error: isSetupError ? message : "We couldn’t export your data. Check your connection and try again." },
      { status: isSetupError ? 503 : 500 },
    );
  }
}
