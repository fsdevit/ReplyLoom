import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({ enabled: z.boolean() }).strict();

export async function POST(request: Request) {
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Send your email preference as JSON." }, { status: 400 }); }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose whether you want Google updates by email." }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to update this email preference." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`google-interest:${user.id}`, user.id), { limit: 10, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve changed this preference several times. Please wait and try again." }, { status: 429 });
    const { data: profile, error: profileError } = await supabase.from("profiles").select("notification_preferences").eq("id", user.id).maybeSingle();
    if (profileError) throw profileError;
    if (!profile) return NextResponse.json({ error: "We couldn’t find your profile. Refresh the page and try again." }, { status: 404 });
    const current = profile.notification_preferences && typeof profile.notification_preferences === "object" && !Array.isArray(profile.notification_preferences)
      ? profile.notification_preferences as Record<string, unknown>
      : {};
    const preferences: Record<string, unknown> = { ...current, google_updates: parsed.data.enabled };
    if (!parsed.data.enabled) delete preferences.google_update_notified_at;
    const { error: updateError } = await supabase.from("profiles").update({ notification_preferences: preferences }).eq("id", user.id);
    if (updateError) throw updateError;
    return NextResponse.json({ success: true, enabled: parsed.data.enabled });
  } catch {
    return NextResponse.json({ error: "We couldn’t save this email preference. Check your connection and try again." }, { status: 500 });
  }
}
