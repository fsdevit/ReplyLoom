import { NextResponse } from "next/server";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { getPlan } from "@/lib/plans";
import { getStripeClient } from "@/lib/stripe";
import { getServerEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("stripe-portal-ip", requestIp(request)), { limit: 20, window: "1 h" });
    if (!ipLimit.success) return NextResponse.json({ error: "Too many billing requests came from this network. Please wait and try again." }, { status: 429 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to manage billing." }, { status: 401 });
    const userLimit = await checkRateLimit(rateLimitKey(`stripe-portal:${user.id}`, user.id), { limit: 10, window: "1 h" });
    if (!userLimit.success) return NextResponse.json({ error: "You’ve opened billing settings several times recently. Please wait and try again." }, { status: 429 });

    const plan = await getPlan(user.id);
    if (!plan.stripeCustomerId) {
      return NextResponse.json({ error: "Your account has no billing profile yet. Choose a paid plan first." }, { status: 409 });
    }
    const siteUrl = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
    const portal = await getStripeClient().billingPortal.sessions.create({
      customer: plan.stripeCustomerId,
      return_url: `${siteUrl}/settings/billing`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "We couldn’t open billing settings. Try again." },
      { status: message.includes("not configured") ? 503 : 502 },
    );
  }
}
