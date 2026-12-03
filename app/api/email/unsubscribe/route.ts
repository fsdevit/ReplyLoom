import { NextResponse } from "next/server";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { verifyEmailUnsubscribeToken } from "@/lib/email-preferences";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function getToken(request: Request) {
  return new URL(request.url).searchParams.get("token") ?? "";
}

function invalidLink() {
  return new NextResponse("This unsubscribe link is not valid. Open ReplyMosaic settings to manage email notifications.", {
    status: 400,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  try {
    const limit = await checkRateLimit(rateLimitKey("email-unsubscribe", requestIp(request)), { limit: 30, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "Please wait a little before trying again." }, { status: 429 });
    const token = getToken(request);
    if (!verifyEmailUnsubscribeToken(token)) return invalidLink();
    const escapedToken = token.replace(/&/gu, "&amp;").replace(/"/gu, "&quot;").replace(/</gu, "&lt;");
    return new NextResponse(
      `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Email preferences | ReplyMosaic</title><body style="margin:0;background:#f8fafc;color:#0f172a;font-family:Arial,sans-serif"><main style="max-width:520px;margin:12vh auto;padding:32px;background:#fff;border:1px solid #e2e8f0;border-radius:12px"><p style="color:#b45309;font-weight:bold">ReplyMosaic</p><h1 style="font-size:24px">Unsubscribe from these emails?</h1><p style="line-height:1.6;color:#475569">You can stop this type of ReplyMosaic email. Other account emails will not be affected.</p><form method="post" action="/api/email/unsubscribe?token=${escapedToken}"><button style="min-height:44px;padding:0 18px;border:0;border-radius:8px;background:#f59e0b;color:#1f2937;font-weight:bold" type="submit">Unsubscribe</button></form></main></body></html>`,
      { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Email preferences are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const limit = await checkRateLimit(rateLimitKey("email-unsubscribe", requestIp(request)), { limit: 30, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "Please wait a little before trying again." }, { status: 429 });
    const subscription = verifyEmailUnsubscribeToken(getToken(request));
    if (!subscription) return invalidLink();

    const admin = createSupabaseAdminClient();
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("notification_preferences")
      .eq("id", subscription.userId)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!profile) return invalidLink();
    const current = profile.notification_preferences && typeof profile.notification_preferences === "object" && !Array.isArray(profile.notification_preferences)
      ? profile.notification_preferences as Record<string, unknown>
      : {};
    const { error: updateError } = await admin
      .from("profiles")
      .update({ notification_preferences: { ...current, [subscription.preference]: false } })
      .eq("id", subscription.userId);
    if (updateError) throw updateError;

    return new NextResponse(
      "<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Unsubscribed | ReplyMosaic</title><body style=\"margin:0;background:#f8fafc;color:#0f172a;font-family:Arial,sans-serif\"><main style=\"max-width:520px;margin:12vh auto;padding:32px;background:#fff;border:1px solid #e2e8f0;border-radius:12px\"><p style=\"color:#b45309;font-weight:bold\">ReplyMosaic</p><h1 style=\"font-size:24px\">You’re unsubscribed</h1><p style=\"line-height:1.6;color:#475569\">We’ll stop sending this type of email. You can change your preferences any time in your account settings.</p></main></body></html>",
      { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "We couldn’t update your email preferences. Please try again." }, { status: 503 });
  }
}
