import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { encryptGoogleRefreshToken, exchangeGoogleAuthorizationCode } from "@/lib/google/oauth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const callbackSchema = z.object({
  state: z.string().min(20).max(200).optional(),
  code: z.string().min(1).max(4096).optional(),
  error: z.string().max(200).optional(),
}).passthrough();

export async function GET(request: NextRequest) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile is not connected yet." }, { status: 404 });
  const siteUrl = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
  const response = NextResponse.redirect(`${siteUrl}/locations?google=error`);
  const cookieNames = ["replymosaic_google_oauth_state", "replymosaic_google_business", "replymosaic_google_location"];
  for (const name of cookieNames) response.cookies.set(name, "", { httpOnly: true, sameSite: "lax", path: "/api/google/callback", maxAge: 0 });
  try {
    const limit = await checkRateLimit(rateLimitKey("google-oauth-callback", requestIp(request)), { limit: 10, window: "1 h" });
    if (!limit.success) return response;
    const url = new URL(request.url);
    const parsedQuery = callbackSchema.safeParse({
      state: url.searchParams.get("state") ?? undefined,
      code: url.searchParams.get("code") ?? undefined,
      error: url.searchParams.get("error") ?? undefined,
    });
    if (!parsedQuery.success || parsedQuery.data.error) return response;
    const { state, code } = parsedQuery.data;
    const decodedState = request.cookies.get("replymosaic_google_oauth_state")?.value ?? "";
    const decodedBusinessId = request.cookies.get("replymosaic_google_business")?.value ?? "";
    const decodedLocationId = request.cookies.get("replymosaic_google_location")?.value ?? "";
    if (!state || state !== decodedState || !code || !z.string().uuid().safeParse(decodedBusinessId).success || !z.string().uuid().safeParse(decodedLocationId).success) {
      return response;
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return response;
    const { data: business, error: businessError } = await supabase.from("businesses").select("id, owner_id").eq("id", decodedBusinessId).maybeSingle();
    if (businessError || !business || business.owner_id !== user.id) return response;
    const { data: location, error: locationError } = await supabase.from("locations").select("id, business_id").eq("id", decodedLocationId).maybeSingle();
    if (locationError || !location || location.business_id !== business.id) return response;

    const token = await exchangeGoogleAuthorizationCode(code);
    if (!token.refresh_token) return response;
    const admin = createSupabaseAdminClient();
    const { error: saveError } = await admin.from("google_connections").upsert({
      business_id: business.id,
      owner_id: user.id,
      refresh_token_encrypted: encryptGoogleRefreshToken(token.refresh_token),
      scope: token.scope ?? "https://www.googleapis.com/auth/business.manage",
    }, { onConflict: "business_id" });
    if (saveError) throw saveError;

    const success = NextResponse.redirect(`${siteUrl}/locations/${decodedLocationId}?google=connected`);
    for (const name of cookieNames) success.cookies.set(name, "", { httpOnly: true, sameSite: "lax", path: "/api/google/callback", maxAge: 0 });
    return success;
  } catch {
    for (const name of cookieNames) response.cookies.set(name, "", { httpOnly: true, sameSite: "lax", path: "/api/google/callback", maxAge: 0 });
    return response;
  }
}
