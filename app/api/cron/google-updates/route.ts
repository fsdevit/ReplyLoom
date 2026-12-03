import { NextResponse } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/cron";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { sendGoogleAvailabilityEmail } from "@/lib/resend";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type Preferences = Record<string, unknown> | null;

export async function GET(request: Request) {
  try {
    const env = getServerEnv();
    if (!env.CRON_SECRET) return NextResponse.json({ error: "The scheduled Google update job is not configured." }, { status: 503 });
    if (!isAuthorizedCronRequest(request)) return NextResponse.json({ error: "This scheduled job requires valid authorization." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey("cron-google-updates", requestIp(request)), { limit: 2, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "This update job has run too many times recently." }, { status: 429 });
    if (!env.GOOGLE_BUSINESS_ENABLED) return NextResponse.json({ notified: 0, skipped: true });

    const admin = createSupabaseAdminClient();
    const { data: profiles, error } = await admin.from("profiles").select("id, email, full_name, notification_preferences");
    if (error) throw error;
    let notified = 0;
    let errors = 0;
    for (const profile of profiles ?? []) {
      const value = profile.notification_preferences;
      const preferences: Preferences = value && typeof value === "object" && !Array.isArray(value) ? value as Preferences : null;
      if (preferences?.google_updates !== true || preferences.google_update_notified_at || !profile.email) continue;
      try {
        await sendGoogleAvailabilityEmail({ to: profile.email, name: profile.full_name });
        const { error: saveError } = await admin.from("profiles").update({
          notification_preferences: { ...preferences, google_update_notified_at: new Date().toISOString() },
        }).eq("id", profile.id);
        if (saveError) throw saveError;
        notified += 1;
      } catch {
        errors += 1;
      }
    }
    return NextResponse.json({ notified, errors });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "The Google availability job could not finish. Check its server configuration and try again." },
      { status: message.includes("not configured") ? 503 : 500 },
    );
  }
}
