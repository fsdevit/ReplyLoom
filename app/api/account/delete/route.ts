import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { getStripeClient } from "@/lib/stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const requestSchema = z.object({ confirmation: z.literal("DELETE") }).strict();

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("account-delete-ip", requestIp(request)), { limit: 5, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json(
        { error: "You’ve tried this action several times. Please wait and try again." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfter) } },
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "Account actions are temporarily unavailable. Try again later." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Confirm account deletion by typing DELETE." }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Confirm account deletion by typing DELETE." }, { status: 400 });

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Log in again before deleting your account." }, { status: 401 });

    const limit = await checkRateLimit(rateLimitKey(`account-delete:${user.id}`, requestIp(request)), { limit: 2, window: "1 h" });
    if (!limit.success) {
      return NextResponse.json(
        { error: "You’ve tried this action several times. Please wait and try again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }

    const { data: plan, error: planError } = await supabase
      .from("plans_state")
      .select("stripe_subscription_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (planError) throw new Error("We couldn’t check your subscription. Your account was not deleted.");

    const admin = createSupabaseAdminClient();
    if (plan?.stripe_subscription_id) {
      try {
        const stripe = getStripeClient();
        const subscription = await stripe.subscriptions.retrieve(plan.stripe_subscription_id);
        if (subscription.status !== "canceled" && subscription.status !== "incomplete_expired") {
          await stripe.subscriptions.cancel(subscription.id);
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes("not configured")) throw error;
        return NextResponse.json(
          { error: "We couldn’t cancel your active subscription. Your account was not deleted." },
          { status: 502 },
        );
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw new Error("Your subscription was canceled, but we couldn’t delete your account. Contact support for help.");

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const isSetupError = message.includes("not configured");
    return NextResponse.json(
      { error: isSetupError ? message : message || "We couldn’t delete your account. Try again or contact support." },
      { status: isSetupError ? 503 : 500 },
    );
  }
}
