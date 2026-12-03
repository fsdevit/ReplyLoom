import { NextResponse } from "next/server";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { onboardingStepSchema } from "@/lib/onboarding/schema";
import { assertCanAddLocation, assertPlanFeature, PlanLimitError } from "@/lib/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function getOwnedBusinessId(supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>, userId: string) {
  const { data, error } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", userId)
    .order("created_at")
    .limit(1);
  if (error) throw error;
  return data?.[0]?.id ?? null;
}

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("onboarding-ip", requestIp(request)), { limit: 20, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json({ error: "Too many onboarding changes came from this network. Please wait and try again." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfter) },
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Send the onboarding details as JSON." }, { status: 400 });
    }
    const parsed = onboardingStepSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check these details and try again." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Log in to set up your workspace." }, { status: 401 });
    const userLimit = await checkRateLimit(rateLimitKey(`onboarding-user:${user.id}`, user.id), { limit: 30, window: "1 h" });
    if (!userLimit.success) {
      return NextResponse.json({ error: "You’ve made several setup changes. Wait a little and try again." }, {
        status: 429,
        headers: { "Retry-After": String(userLimit.retryAfter) },
      });
    }

    const input = parsed.data;
    if (input.step === 1) {
      const businessId = await getOwnedBusinessId(supabase, user.id);
      const values = { name: input.name, type: input.type, city: input.city, languages: input.languages };
      if (businessId) {
        const { error } = await supabase.from("businesses").update(values).eq("id", businessId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("businesses").insert({ ...values, owner_id: user.id });
        if (error) throw error;
      }
      return NextResponse.json({ success: true });
    }

    const businessId = await getOwnedBusinessId(supabase, user.id);
    if (!businessId) return NextResponse.json({ error: "Save your business details before continuing." }, { status: 409 });

    if (input.step === 2) {
      const { data: locations, error: locationError } = await supabase
        .from("locations")
        .select("id")
        .eq("business_id", businessId)
        .order("created_at")
        .limit(1);
      if (locationError) throw locationError;
      const values = {
        name: input.name,
        address: input.address,
        google_review_url: input.googleReviewUrl,
      };
      const existingId = locations?.[0]?.id;
      const locationPlan = !existingId ? await assertCanAddLocation(user.id) : null;
      const result = existingId
        ? await supabase.from("locations").update(values).eq("id", existingId)
        : await supabase.from("locations").insert({ ...values, business_id: businessId });
      if (result.error?.code === "23514") {
        const locationLimit = locationPlan?.locationLimit ?? 1;
        return NextResponse.json({
          code: "plan_limit_reached",
          error: `Your plan includes up to ${locationLimit} location${locationLimit === 1 ? "" : "s"}. Upgrade to add another.`,
        }, { status: 403 });
      }
      if (result.error) throw result.error;
      return NextResponse.json({ success: true });
    }

    if (input.step === 3) {
      const sampleReplies = input.sampleReplies.filter(Boolean);
      if (sampleReplies.length > 0) await assertPlanFeature(user.id, "toneTraining");
      const { error } = await supabase.from("tone_profiles").upsert({
        business_id: businessId,
        tone: input.tone,
        do_list: input.doList,
        dont_list: input.dontList,
        signature: input.signature,
        owner_name: input.ownerName,
        sample_replies: sampleReplies,
        default_length: input.defaultLength,
      }, { onConflict: "business_id" });
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    const { error } = await supabase
      .from("profiles")
      .update({ onboarding_completed_at: new Date().toISOString() })
      .eq("id", user.id);
    if (error) throw error;
    return NextResponse.json({ success: true, next: input.choice === "add" ? "/inbox?import=1" : "/dashboard" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (error instanceof PlanLimitError) {
      return NextResponse.json({ code: error.code, error: message }, { status: 403 });
    }
    const setupError = message.includes("not configured");
    return NextResponse.json(
      { error: setupError ? message : "We couldn’t save this step. Check your connection and try again." },
      { status: setupError ? 503 : 500 },
    );
  }
}
