import { NextResponse } from "next/server";
import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { loadInsights } from "@/lib/reviews/insights-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { z } from "zod";
import { assertPlanFeature, PlanLimitError } from "@/lib/plans";

const querySchema = z.object({ locationId: z.string().uuid().optional() }).strict();

export async function GET(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to view your monthly report." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`insights-monthly:${user.id}`, user.id), { limit: 30, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve requested several reports recently. Please wait and try again." }, { status: 429 });

    const url = new URL(request.url);
    const parsedQuery = querySchema.safeParse({
      locationId: url.searchParams.get("locationId") || undefined,
    });
    if (!parsedQuery.success) return NextResponse.json({ error: "Choose a valid location." }, { status: 400 });
    const locationQuery = supabase.from("locations").select("business_id").order("created_at").limit(1);
    const { data: location, error: locationError } = parsedQuery.data.locationId
      ? await supabase.from("locations").select("business_id").eq("id", parsedQuery.data.locationId).maybeSingle()
      : await locationQuery.maybeSingle();
    if (locationError) throw locationError;
    if (parsedQuery.data.locationId && !location) return NextResponse.json({ error: "Choose a location in your workspace." }, { status: 404 });
    await assertPlanFeature(user.id, "monthlyReport", location?.business_id);
    const period = startOfMonth(subMonths(new Date(), 1));
    const query = {
      locationId: parsedQuery.data.locationId,
      startDate: format(period, "yyyy-MM-dd"),
      endDate: format(endOfMonth(period), "yyyy-MM-dd"),
    };
    const result = await loadInsights(supabase, query);
    return NextResponse.json({ ...query, insights: result.insights });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (error instanceof PlanLimitError) return NextResponse.json({ error: message }, { status: 403 });
    return NextResponse.json({
      error: message.includes("not in your workspace") ? message : "We couldn’t load your monthly report. Check your connection and try again.",
    }, { status: message.includes("not in your workspace") ? 404 : 500 });
  }
}
