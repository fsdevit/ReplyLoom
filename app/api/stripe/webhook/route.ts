import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { getMissingEnvMessage, getServerEnv } from "@/lib/env";
import { sendPaymentFailedEmail, sendPlanUpgradedEmail } from "@/lib/resend";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { getStripeClient } from "@/lib/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasActivePlan, type PlanName } from "@/lib/plans";

const userIdSchema = z.string().uuid();

function customerId(value: string | Stripe.Customer | Stripe.DeletedCustomer) {
  return typeof value === "string" ? value : value.id;
}

function subscriptionIdFromInvoice(invoice: Stripe.Invoice) {
  const subscription = invoice.subscription;
  return typeof subscription === "string" ? subscription : subscription?.id ?? null;
}

function planFromPrice(priceId: string, env: ReturnType<typeof getServerEnv>): PlanName | null {
  if ([env.STRIPE_PRICE_PRO_MONTHLY, env.STRIPE_PRICE_PRO_YEARLY].includes(priceId)) return "pro";
  if ([env.STRIPE_PRICE_MULTI_MONTHLY, env.STRIPE_PRICE_MULTI_YEARLY].includes(priceId)) return "multi";
  return null;
}

async function findUserId(input: { userId?: string | null; subscriptionId?: string | null; customerId?: string | null }) {
  const parsedUserId = input.userId ? userIdSchema.safeParse(input.userId) : null;
  if (parsedUserId?.success) return parsedUserId.data;
  const admin = createSupabaseAdminClient();
  if (input.subscriptionId) {
    const { data, error } = await admin.from("plans_state").select("user_id").eq("stripe_subscription_id", input.subscriptionId).maybeSingle();
    if (error) throw error;
    if (data?.user_id) return data.user_id;
  }
  if (input.customerId) {
    const { data, error } = await admin.from("plans_state").select("user_id").eq("stripe_customer_id", input.customerId).maybeSingle();
    if (error) throw error;
    if (data?.user_id) return data.user_id;
  }
  return null;
}

async function syncSubscription(subscription: Stripe.Subscription, eventId: string, hintedUserId?: string | null) {
  const env = getServerEnv();
  const subscriptionCustomerId = customerId(subscription.customer);
  const userId = await findUserId({
    userId: hintedUserId ?? subscription.metadata.user_id,
    subscriptionId: subscription.id,
    customerId: subscriptionCustomerId,
  });
  if (!userId) throw new Error("The subscription could not be matched to an account.");

  const matchingItems = subscription.items.data.flatMap((item) => {
    const plan = planFromPrice(item.price.id, env);
    return plan ? [{ plan, quantity: item.quantity ?? 1 }] : [];
  });
  const selectedPlan = matchingItems[0]?.plan;
  if (!selectedPlan) throw new Error("The subscription price is not configured in ReplyMosaic.");
  if (matchingItems.some((item) => item.plan !== selectedPlan)) {
    throw new Error("The subscription contains incompatible ReplyMosaic plan prices.");
  }
  const paidStatus = ["active", "trialing", "past_due"].includes(subscription.status);
  const plan: PlanName = paidStatus ? selectedPlan : "free";
  const locationLimit = plan === "pro"
    ? matchingItems.reduce((total, item) => total + item.quantity, 0)
    : plan === "multi" ? 5 : 1;
  const currentPeriodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000).toISOString()
    : null;

  const admin = createSupabaseAdminClient();
  const { data: account, error: accountError } = await admin.from("profiles").select("id").eq("id", userId).maybeSingle();
  if (accountError) throw accountError;
  if (!account) return;
  const { data: previous, error: previousError } = await admin.from("plans_state")
    .select("plan, status, current_period_end, location_limit, stripe_subscription_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (previousError) throw previousError;
  if (previous?.stripe_subscription_id && previous.stripe_subscription_id !== subscription.id) return;
  const previousPlanIsActive = hasActivePlan(
    previous?.plan ?? "free",
    previous?.status ?? "active",
    previous?.current_period_end ?? null,
  );
  const isUpgrade = plan !== "free" && (
    !previousPlanIsActive
    || (previous?.plan === "pro" && plan === "multi")
    || (previous?.plan === "pro" && plan === "pro" && locationLimit > (previous.location_limit ?? 1))
  );
  if (isUpgrade) {
    const { data: profile, error: profileError } = await admin.from("profiles")
      .select("email, full_name")
      .eq("id", userId)
      .maybeSingle();
    if (profileError) throw profileError;
    if (profile?.email) {
      const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
      await sendPlanUpgradedEmail({
        to: profile.email,
        name: profile.full_name ?? "",
        plan: selectedPlan === "pro" ? "pro" : "multi",
        billingUrl: `${siteUrl}/settings/billing`,
        eventId,
      });
    }
  }

  const { error: updateError } = await admin.from("plans_state").upsert({
    user_id: userId,
    plan,
    location_limit: locationLimit,
    stripe_customer_id: subscriptionCustomerId,
    stripe_subscription_id: subscription.id,
    status: subscription.status,
    current_period_end: currentPeriodEnd,
    cancel_at_period_end: subscription.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (updateError) throw updateError;
}

async function downgradeSubscription(subscription: Stripe.Subscription) {
  const subscriptionCustomerId = customerId(subscription.customer);
  const userId = await findUserId({
    userId: subscription.metadata.user_id,
    subscriptionId: subscription.id,
    customerId: subscriptionCustomerId,
  });
  if (!userId) return;
  const admin = createSupabaseAdminClient();
  const { data: current, error: currentError } = await admin.from("plans_state")
    .select("stripe_subscription_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (currentError) throw currentError;
  if (current?.stripe_subscription_id && current.stripe_subscription_id !== subscription.id) return;
  const { error } = await admin.from("plans_state").update({
    plan: "free",
    location_limit: 1,
    stripe_customer_id: subscriptionCustomerId,
    stripe_subscription_id: null,
    status: "canceled",
    current_period_end: null,
    cancel_at_period_end: false,
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId);
  if (error) throw error;
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice, eventId: string) {
  const customer = invoice.customer;
  if (!customer) return;
  const customerValue = customerId(customer);
  const userId = await findUserId({ customerId: customerValue, subscriptionId: subscriptionIdFromInvoice(invoice) });
  if (!userId) return;
  const admin = createSupabaseAdminClient();
  const subscriptionId = subscriptionIdFromInvoice(invoice);
  if (subscriptionId) {
    const { data: current, error: currentError } = await admin.from("plans_state")
      .select("stripe_subscription_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (currentError) throw currentError;
    if (current?.stripe_subscription_id && current.stripe_subscription_id !== subscriptionId) return;
  }
  const { error: updateError } = await admin.from("plans_state").update({
    status: "past_due",
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId);
  if (updateError) throw updateError;
  const { data: profile, error: profileError } = await admin.from("profiles")
    .select("email, full_name")
    .eq("id", userId)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile?.email) return;
  const siteUrl = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
  await sendPaymentFailedEmail({
    to: profile.email,
    name: profile.full_name ?? "",
    billingUrl: `${siteUrl}/settings/billing`,
    eventId,
  });
}

async function handleEvent(event: Stripe.Event) {
  const stripe = getStripeClient();
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "subscription" || !session.subscription) return;
      const userId = session.metadata?.user_id ?? session.client_reference_id;
      const subscription = typeof session.subscription === "string"
        ? await stripe.subscriptions.retrieve(session.subscription)
        : session.subscription;
      await syncSubscription(subscription, event.id, userId);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
      await syncSubscription(event.data.object, event.id);
      return;
    case "customer.subscription.deleted":
      await downgradeSubscription(event.data.object);
      return;
    case "invoice.payment_succeeded": {
      const subscriptionId = subscriptionIdFromInvoice(event.data.object);
      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        await syncSubscription(subscription, event.id);
      }
      return;
    }
    case "invoice.payment_failed":
      await handleInvoicePaymentFailed(event.data.object, event.id);
      return;
    default:
      return;
  }
}

export async function POST(request: Request) {
  try {
    const env = getServerEnv();
    const webhookSecret = env.STRIPE_WEBHOOK_SECRET;
    const missingStripeEnv = [
      !env.STRIPE_SECRET_KEY && "STRIPE_SECRET_KEY",
      !webhookSecret && "STRIPE_WEBHOOK_SECRET",
    ].filter((value): value is string => Boolean(value));
    if (!env.STRIPE_SECRET_KEY || !webhookSecret) {
      return NextResponse.json({ error: getMissingEnvMessage(missingStripeEnv) }, { status: 503 });
    }
    const limit = await checkRateLimit(rateLimitKey("stripe-webhook", requestIp(request)), { limit: 300, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "Too many webhook requests were received." }, { status: 429 });

    const signature = request.headers.get("stripe-signature");
    if (!signature) return NextResponse.json({ error: "Stripe signature is required." }, { status: 400 });
    const rawBody = await request.text();
    let event: Stripe.Event;
    try {
      event = getStripeClient().webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch {
      return NextResponse.json({ error: "The Stripe signature could not be verified." }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();
    const { data: claimed, error: claimError } = await admin.rpc("claim_stripe_webhook_event", {
      target_event_id: event.id,
      target_event_type: event.type,
    });
    if (claimError) throw claimError;
    if (!claimed) return NextResponse.json({ received: true, duplicate: true });

    try {
      await handleEvent(event);
      const { error: finishError } = await admin.from("stripe_webhook_events")
        .update({ status: "processed", processed_at: new Date().toISOString() })
        .eq("event_id", event.id);
      if (finishError) throw finishError;
    } catch (error) {
      const { error: resetError } = await admin.from("stripe_webhook_events")
        .update({ status: "failed" })
        .eq("event_id", event.id);
      if (resetError) throw new Error("The Stripe event could not be marked for retry.");
      throw error;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "The Stripe event could not be processed. Stripe can retry this event." },
      { status: message.includes("not configured") ? 503 : 500 },
    );
  }
}
