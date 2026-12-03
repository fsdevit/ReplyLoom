import { NextResponse } from "next/server";
import { z } from "zod";
import { assertCanAddLocation, PlanLimitError } from "@/lib/plans";
import { locationCreateSchema } from "@/lib/locations/schema";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("location-create-ip", requestIp(request)), { limit: 15, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json({ error: "Too many location changes came from this network. Please wait and try again." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfter) },
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Send the location details as JSON." }, { status: 400 });
    }
    const parsed = locationCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the location details." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to add a location." }, { status: 401 });
    const userLimit = await checkRateLimit(rateLimitKey(`location-create:${user.id}`, user.id), { limit: 10, window: "1 h" });
    if (!userLimit.success) {
      return NextResponse.json({ error: "You’ve made several location changes recently. Please wait and try again." }, {
        status: 429,
        headers: { "Retry-After": String(userLimit.retryAfter) },
      });
    }

    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", user.id)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    if (businessError) throw businessError;
    if (!business) return NextResponse.json({ error: "Set up your business before adding a location." }, { status: 409 });

    const plan = await assertCanAddLocation(user.id);
    const { data: location, error: insertError } = await supabase.from("locations").insert({
      business_id: business.id,
      name: parsed.data.name,
      address: parsed.data.address,
      google_review_url: parsed.data.googleReviewUrl || null,
    }).select("id").single();
    if (insertError) {
      if (insertError.code === "23514") {
        return NextResponse.json({ code: "plan_limit_reached", error: `Your plan includes up to ${plan.locationLimit} location${plan.locationLimit === 1 ? "" : "s"}. Upgrade to add another.` }, { status: 403 });
      }
      throw insertError;
    }
    return NextResponse.json({ success: true, locationId: location.id });
  } catch (error) {
    if (error instanceof PlanLimitError) {
      return NextResponse.json({ code: error.code, error: error.message }, { status: 403 });
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? "Check the location details." }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "We couldn’t add this location. Check your connection and try again." },
      { status: message.includes("not configured") ? 503 : 500 },
    );
  }
}
