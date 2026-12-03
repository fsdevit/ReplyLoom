import { NextResponse } from "next/server";
import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import { isAuthorizedCronRequest } from "@/lib/cron";
import { getServerEnv } from "@/lib/env";
import { hasActivePlan } from "@/lib/plans";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { loadInsights } from "@/lib/reviews/insights-server";
import { sendMonthlyReportEmail } from "@/lib/resend";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function reportsEnabled(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return true;
  return (value as Record<string, unknown>).monthly_reports !== false;
}

export async function GET(request: Request) {
  try {
    const env = getServerEnv();
    if (!env.CRON_SECRET) {
      return NextResponse.json({ error: "The scheduled report job is not configured." }, { status: 503 });
    }
    if (!isAuthorizedCronRequest(request)) {
      return NextResponse.json({ error: "This scheduled job requires valid authorization." }, { status: 401 });
    }
    const limit = await checkRateLimit(rateLimitKey("cron-monthly-report", requestIp(request)), { limit: 2, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "This report job has run too many times recently." }, { status: 429 });

    const period = startOfMonth(subMonths(new Date(), 1));
    const end = endOfMonth(period);
    const startDate = format(period, "yyyy-MM-dd");
    const endDate = format(end, "yyyy-MM-dd");
    const periodLabel = format(period, "MMMM yyyy");
    const admin = createSupabaseAdminClient();
    const [{ data: locations, error: locationsError }, { data: businesses, error: businessesError }] = await Promise.all([
      admin.from("locations").select("id, name, business_id"),
      admin.from("businesses").select("id, owner_id, name"),
    ]);
    if (locationsError) throw locationsError;
    if (businessesError) throw businessesError;
    if (!locations?.length || !businesses?.length) return NextResponse.json({ period: startDate, built: 0, emailed: 0, errors: 0 });
    const businessById = new Map((businesses ?? []).map((business) => [business.id, business]));
    const ownerIds = [...new Set((businesses ?? []).map((business) => business.owner_id))];
    const { data: plans, error: plansError } = await admin.from("plans_state").select("user_id, plan, status, current_period_end").in("user_id", ownerIds);
    if (plansError) throw plansError;
    const eligibleOwners = new Set((plans ?? []).filter((plan) =>
      hasActivePlan(plan.plan, plan.status, plan.current_period_end),
    ).map((plan) => plan.user_id));
    if (!eligibleOwners.size) return NextResponse.json({ period: startDate, built: 0, emailed: 0, errors: 0 });
    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id, email, notification_preferences")
      .in("id", [...eligibleOwners]);
    if (profilesError) throw profilesError;
    const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

    let built = 0;
    let emailed = 0;
    let errors = 0;
    for (const location of locations ?? []) {
      const business = businessById.get(location.business_id);
      if (!business || !eligibleOwners.has(business.owner_id)) continue;
      try {
        const { data: previousReport, error: previousReportError } = await admin.from("reports")
          .select("sent_at")
          .eq("location_id", location.id)
          .eq("period", startDate)
          .maybeSingle();
        if (previousReportError) throw previousReportError;
        if (previousReport?.sent_at) {
          built += 1;
          continue;
        }
        const { insights } = await loadInsights(admin, { locationId: location.id, startDate, endDate });
        const { error: saveError } = await admin.from("reports").upsert({
          location_id: location.id,
          period: startDate,
          data: insights,
        }, { onConflict: "location_id,period" });
        if (saveError) throw saveError;
        built += 1;

        const profile = profileById.get(business.owner_id);
        if (!profile?.email || !reportsEnabled(profile.notification_preferences)) continue;
        const reportUrl = `${env.NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "")}/insights?locationId=${encodeURIComponent(location.id)}&startDate=${startDate}&endDate=${endDate}`;
        await sendMonthlyReportEmail({
          userId: business.owner_id,
          to: profile.email,
          businessName: business.name,
          locationName: location.name,
          periodLabel,
          reviewCount: insights.reviewCount,
          averageRating: insights.averageRating,
          responseRate: insights.responseRate,
          reportUrl,
        });
        const { error: sentError } = await admin.from("reports").update({ sent_at: new Date().toISOString() }).eq("location_id", location.id).eq("period", startDate);
        if (sentError) throw sentError;
        emailed += 1;
      } catch {
        errors += 1;
      }
    }
    return NextResponse.json({ period: startDate, built, emailed, errors });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "The monthly report job could not finish. Check its server configuration and try again." },
      { status: message.includes("not configured") ? 503 : 500 },
    );
  }
}
