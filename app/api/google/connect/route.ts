import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createGoogleAuthorizationUrl } from "@/lib/google/oauth";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile is not connected yet." }, { status: 404 });
  try {
    const url = new URL(request.url);
    const parsedIds = z.object({ businessId: z.string().uuid(), locationId: z.string().uuid() }).safeParse({
      businessId: url.searchParams.get("businessId"),
      locationId: url.searchParams.get("locationId"),
    });
    if (!parsedIds.success) {
      return NextResponse.json({ error: "Choose a business location before connecting Google." }, { status: 400 });
    }
    const { businessId, locationId } = parsedIds.data;

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to connect Google Business Profile." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey("google-oauth-start", requestIp(request)), { limit: 10, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve started several Google connections recently. Please wait and try again." }, { status: 429 });
    const { data: location, error: locationError } = await supabase.from("locations").select("id, business_id").eq("id", locationId).maybeSingle();
    if (locationError) throw locationError;
    if (!location || location.business_id !== businessId) return NextResponse.json({ error: "Choose a location in this business." }, { status: 404 });
    const { data: business, error: businessError } = await supabase.from("businesses").select("id, owner_id").eq("id", businessId).maybeSingle();
    if (businessError) throw businessError;
    if (!business || business.owner_id !== user.id) return NextResponse.json({ error: "Only a business owner can connect Google." }, { status: 403 });

    const state = randomBytes(32).toString("base64url");
    const response = NextResponse.redirect(createGoogleAuthorizationUrl(state));
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set("replymosaic_google_oauth_state", state, { httpOnly: true, secure, sameSite: "lax", path: "/api/google/callback", maxAge: 600 });
    response.cookies.set("replymosaic_google_business", businessId, { httpOnly: true, secure, sameSite: "lax", path: "/api/google/callback", maxAge: 600 });
    response.cookies.set("replymosaic_google_location", locationId, { httpOnly: true, secure, sameSite: "lax", path: "/api/google/callback", maxAge: 600 });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message.includes("not configured") ? message : "We couldn’t start Google authorization. Check the setup and try again." }, { status: message.includes("not configured") ? 503 : 500 });
  }
}
