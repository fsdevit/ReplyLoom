import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { getGoogleAccessToken, listGoogleBusinessLocations } from "@/lib/google/api";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  locationId: z.string().uuid(),
  accountId: z.string().regex(/^accounts\/\d+$/u),
  googleLocationId: z.string().regex(/^locations\/\d+$/u),
}).strict();

export async function POST(request: Request) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile is not connected yet." }, { status: 404 });
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Send valid Google location details as JSON." }, { status: 400 }); }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose a valid Google location and try again." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to connect a Google location." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`google-link:${user.id}`, user.id), { limit: 10, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve changed Google locations several times. Please wait and try again." }, { status: 429 });

    const { data: location, error: locationError } = await supabase.from("locations").select("id, business_id").eq("id", parsed.data.locationId).maybeSingle();
    if (locationError) throw locationError;
    if (!location) return NextResponse.json({ error: "We couldn’t find this location in your workspace." }, { status: 404 });
    const { data: business, error: businessError } = await supabase.from("businesses").select("id, owner_id").eq("id", location.business_id).maybeSingle();
    if (businessError) throw businessError;
    if (!business || business.owner_id !== user.id) return NextResponse.json({ error: "Only the business owner can manage the Google connection." }, { status: 403 });

    const accessToken = await getGoogleAccessToken(business.id);
    const available = await listGoogleBusinessLocations(accessToken);
    const matched = available.find((item) => item.accountId === parsed.data.accountId && item.locationId === parsed.data.googleLocationId);
    if (!matched) return NextResponse.json({ error: "Choose a Google location from the connected account." }, { status: 400 });
    const { error: updateError } = await supabase.from("locations").update({
      google_account_id: matched.accountId,
      google_location_id: matched.locationId,
      google_connection_status: "connected",
    }).eq("id", location.id);
    if (updateError) throw updateError;

    return NextResponse.json({ success: true, locationName: matched.title });
  } catch {
    return NextResponse.json({ error: "We couldn’t connect that Google location. Check the connection and try again." }, { status: 500 });
  }
}
