import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { getGoogleAccessToken, listGoogleBusinessLocations } from "@/lib/google/api";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile is not connected yet." }, { status: 404 });
  try {
    const url = new URL(request.url);
    const locationId = url.searchParams.get("locationId");
    if (!z.string().uuid().safeParse(locationId).success) return NextResponse.json({ error: "Choose a location in your workspace." }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to view Google locations." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`google-accounts:${user.id}`, user.id), { limit: 15, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve requested Google location data several times. Please wait and try again." }, { status: 429 });

    const { data: location, error: locationError } = await supabase.from("locations")
      .select("id, business_id, google_account_id, google_location_id")
      .eq("id", locationId)
      .maybeSingle();
    if (locationError) throw locationError;
    if (!location) return NextResponse.json({ error: "We couldn’t find this location in your workspace." }, { status: 404 });
    const { data: business, error: businessError } = await supabase.from("businesses").select("id, owner_id").eq("id", location.business_id).maybeSingle();
    if (businessError) throw businessError;
    if (!business || business.owner_id !== user.id) return NextResponse.json({ error: "Only the business owner can manage the Google connection." }, { status: 403 });

    const accessToken = await getGoogleAccessToken(business.id);
    const locations = await listGoogleBusinessLocations(accessToken);
    return NextResponse.json({ locations, selected: { accountId: location.google_account_id, locationId: location.google_location_id } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message.includes("not configured") || message.includes("Connect Google") ? message : "We couldn’t load Google locations. Reconnect Google and try again." }, { status: message.includes("not configured") ? 503 : 502 });
  }
}
