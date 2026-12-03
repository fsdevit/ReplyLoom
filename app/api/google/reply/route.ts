import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { getGoogleAccessToken, postGoogleReviewReply } from "@/lib/google/api";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { saveChosenReply } from "@/lib/replies/persistence";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  reviewId: z.string().uuid(),
  variant: z.number().int().min(1).max(3),
  body: z.string().trim().min(1).max(1200),
}).strict();

export async function POST(request: Request) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile is not connected yet." }, { status: 404 });
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Send the reply details as JSON." }, { status: 400 }); }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the reply details and try again." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to post a Google reply." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`google-reply:${user.id}`, user.id), { limit: 20, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve posted several Google replies recently. Please wait and try again." }, { status: 429 });

    const { data: review, error: reviewError } = await supabase.from("reviews")
      .select("id, location_id, source, google_review_name")
      .eq("id", parsed.data.reviewId)
      .maybeSingle();
    if (reviewError) throw reviewError;
    if (!review || review.source !== "google" || !review.google_review_name) {
      return NextResponse.json({ error: "This review is not linked to Google Business Profile." }, { status: 409 });
    }
    const { data: location, error: locationError } = await supabase.from("locations")
      .select("id, business_id, google_account_id, google_location_id")
      .eq("id", review.location_id)
      .maybeSingle();
    if (locationError) throw locationError;
    if (!location?.google_account_id || !location.google_location_id) {
      return NextResponse.json({ error: "Connect this location to Google before posting a reply." }, { status: 409 });
    }
    const { data: business, error: businessError } = await supabase.from("businesses")
      .select("id")
      .eq("id", location.business_id)
      .maybeSingle();
    if (businessError) throw businessError;
    if (!business) return NextResponse.json({ error: "You don’t have access to this business." }, { status: 403 });

    await saveChosenReply(supabase, review.id, parsed.data.variant, parsed.data.body);
    const accessToken = await getGoogleAccessToken(business.id);
    await postGoogleReviewReply(accessToken, review.google_review_name, parsed.data.body);
    const { error: markError } = await supabase.rpc("mark_review_replied", {
      target_review_id: review.id,
      target_variant: parsed.data.variant,
    });
    if (markError) throw markError;
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "We couldn’t post this reply to Google. Check your connection and try again." }, { status: 502 });
  }
}
