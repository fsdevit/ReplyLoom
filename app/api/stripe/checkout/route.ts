import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { getPlan } from "@/lib/plans";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { getStripeClient } from "@/lib/stripe";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const checkoutSchema = z.object({
  plan: z.enum(["pro", "multi"]),
  interval: z.enum(["monthly", "yearly"]),
  quantity: z.number().int().min(1).max(25).default(1),
}).strict();

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("stripe-checkout-ip", requestIp(request)), { limit: 20, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json({ error: "Too many checkout requests came from this network. Please wait and try again." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfter) },
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Send valid billing options as JSON." }, { status: 400 });
    }
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Choose a valid plan." }, { status: 400 });
    if (parsed.data.plan === "multi" && parsed.data.interval === "yearly") {
      return NextResponse.json({ error: "Annual billing is not available for Multi. Choose monthly billing instead." }, { status: 400 });
    }
    if (parsed.data.plan === "multi" && parsed.data.quantity !== 1) {
      return NextResponse.json({ error: "The Multi plan includes up to five locations and cannot be purchased in multiples." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in before choosing a paid plan." }, { status: 401 });
    const userLimit = await checkRateLimit(rateLimitKey(`stripe-checkout:${user.id}`, user.id), { limit: 8, window: "1 h" });
    if (!userLimit.success) return NextResponse.json({ error: "You’ve started several checkouts recently. Please wait and try again." }, { status: 429 });

    const planState = await getPlan(user.id);
    if (planState.stripeSubscriptionId) {
      return NextResponse.json({ error: "You already have a paid subscription. Manage it from billing settings.", code: "subscription_exists" }, { status: 409 });
    }
    if (!planState.stripeCustomerId && !user.email) {
      return NextResponse.json({ error: "Add an email address to your account before starting checkout." }, { status: 400 });
    }

    const env = getServerEnv();
    const priceId = parsed.data.plan === "pro"
      ? parsed.data.interval === "yearly" ? env.STRIPE_PRICE_PRO_YEARLY : env.STRIPE_PRICE_PRO_MONTHLY
      : env.STRIPE_PRICE_MULTI_MONTHLY;
    if (!priceId) {
      const missingKey = parsed.data.plan === "pro"
        ? parsed.data.interval === "yearly" ? "STRIPE_PRICE_PRO_YEARLY" : "STRIPE_PRICE_PRO_MONTHLY"
        : "STRIPE_PRICE_MULTI_MONTHLY";
      return NextResponse.json({ error: `This plan is not configured yet. Add ${missingKey} to the server environment and try again.` }, { status: 503 });
    }

    const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
    const quantity = parsed.data.plan === "pro" ? parsed.data.quantity : 1;
    const metadata = {
      user_id: user.id,
      plan: parsed.data.plan,
      billing_period: parsed.data.interval,
      location_quantity: String(quantity),
    };
    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity }],
      ...(planState.stripeCustomerId ? { customer: planState.stripeCustomerId } : { customer_email: user.email }),
      client_reference_id: user.id,
      metadata,
      subscription_data: { metadata },
      success_url: `${siteUrl}/settings/billing?checkout=success`,
      cancel_url: `${siteUrl}/pricing?checkout=cancelled`,
    });
    if (!session.url) return NextResponse.json({ error: "Stripe did not return a checkout link. Try again." }, { status: 502 });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "We couldn’t start checkout. Check your billing settings and try again." },
      { status: message.includes("not configured") ? 503 : 502 },
    );
  }
}
