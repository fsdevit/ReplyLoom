import { NextResponse } from "next/server";
import { z } from "zod";
import { triageReviews } from "@/lib/ai";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { getGoogleAccessToken, googleRatingToNumber, listGoogleReviews } from "@/lib/google/api";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { createReviewDedupeHash } from "@/lib/reviews/dedupe";
import { detectReviewLanguage } from "@/lib/reviews/language";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const locationIdSchema = z.string().uuid();

async function loadGoogleLocation(locationId: string, ownerOnly: boolean) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: NextResponse.json({ error: "Log in to access Google reviews." }, { status: 401 }) };
  const limit = await checkRateLimit(rateLimitKey(`google-reviews:${user.id}`, user.id), { limit: 20, window: "1 h" });
  if (!limit.success) return { error: NextResponse.json({ error: "You’ve requested Google reviews several times. Please wait and try again." }, { status: 429 }) };
  const { data: location, error: locationError } = await supabase.from("locations")
    .select("id, name, business_id, google_account_id, google_location_id")
    .eq("id", locationId)
    .maybeSingle();
  if (locationError) throw locationError;
  if (!location) return { error: NextResponse.json({ error: "We couldn’t find this location in your workspace." }, { status: 404 }) };
  const { data: business, error: businessError } = await supabase.from("businesses")
    .select("id, owner_id")
    .eq("id", location.business_id)
    .maybeSingle();
  if (businessError) throw businessError;
  if (!business || (ownerOnly && business.owner_id !== user.id)) {
    return { error: NextResponse.json({ error: "You don’t have permission to manage this Google connection." }, { status: 403 }) };
  }
  if (!location.google_account_id || !location.google_location_id) {
    return { error: NextResponse.json({ error: "Connect a Google location before reading its reviews." }, { status: 409 }) };
  }
  return { supabase, user, location, business };
}

async function readLocationId(request: Request, body?: unknown) {
  if (body !== undefined) {
    const parsed = z.object({ locationId: locationIdSchema }).strict().safeParse(body);
    return parsed.success ? parsed.data.locationId : null;
  }
  const candidate = new URL(request.url).searchParams.get("locationId");
  return locationIdSchema.safeParse(candidate).success ? candidate : null;
}

export async function GET(request: Request) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile is not connected yet." }, { status: 404 });
  try {
    const locationId = await readLocationId(request);
    if (!locationId) return NextResponse.json({ error: "Choose a valid location." }, { status: 400 });
    const access = await loadGoogleLocation(locationId, false);
    if ("error" in access) return access.error;
    const token = await getGoogleAccessToken(access.business.id);
    const reviews = await listGoogleReviews(token, access.location.google_account_id, access.location.google_location_id);
    return NextResponse.json({
      reviews: reviews.map((review) => ({
        id: review.name,
        author: review.reviewer?.displayName ?? "Anonymous reviewer",
        rating: googleRatingToNumber(review.starRating),
        text: review.comment,
        date: review.createTime ?? null,
      })),
    });
  } catch {
    return NextResponse.json({ error: "We couldn’t load reviews from Google. Check your connection and try again." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  if (!isGoogleBusinessEnabled()) return NextResponse.json({ error: "Google Business Profile is not connected yet." }, { status: 404 });
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Send a location as JSON." }, { status: 400 }); }
    const locationId = await readLocationId(request, body);
    if (!locationId) return NextResponse.json({ error: "Choose a valid location." }, { status: 400 });
    const access = await loadGoogleLocation(locationId, true);
    if ("error" in access) return access.error;
    const token = await getGoogleAccessToken(access.business.id);
    const externalReviews = await listGoogleReviews(token, access.location.google_account_id, access.location.google_location_id);
    const textReviews = externalReviews.filter((review) => review.comment.trim());
    if (!textReviews.length) return NextResponse.json({ inserted: 0, duplicates: 0, urgent: 0, message: "There are no written Google reviews to import yet." });

    const analyses = await triageReviews(textReviews.map((review) => ({ rating: googleRatingToNumber(review.starRating), text: review.comment })));
    const rows = textReviews.map((review, index) => {
      const author = review.reviewer?.displayName?.slice(0, 200) ?? "";
      const created = review.createTime && !Number.isNaN(Date.parse(review.createTime)) ? new Date(review.createTime) : new Date();
      const reviewDate = created.toISOString().slice(0, 10);
      const analysis = analyses[index];
      return {
        location_id: access.location.id,
        author,
        rating: googleRatingToNumber(review.starRating),
        text: review.comment.trim(),
        language: detectReviewLanguage(review.comment),
        review_date: created.toISOString(),
        source: "google" as const,
        text_hash: createReviewDedupeHash(author, reviewDate, `${review.name}\n${review.comment}`),
        google_review_name: review.name,
        sentiment: analysis.sentiment,
        urgency: analysis.urgency,
        urgency_reason: analysis.urgencyReason,
        status: analysis.urgency === "high" ? "flagged" as const : "needs_reply" as const,
      };
    });
    const distinctRows = [...new Map(rows.map((row) => [row.text_hash, row])).values()];
    const { data: inserted, error: insertError } = await access.supabase.from("reviews")
      .upsert(distinctRows, { onConflict: "location_id,text_hash", ignoreDuplicates: true })
      .select("id, text_hash");
    if (insertError) throw insertError;

    const analysisByHash = new Map(rows.map((row, index) => [row.text_hash, analyses[index]]));
    const topics = (inserted ?? []).flatMap((review) => (analysisByHash.get(review.text_hash)?.topics ?? []).map((topic) => ({
      review_id: review.id,
      topic: topic.topic,
      sentiment: topic.sentiment,
    })));
    if (topics.length) {
      const { error: topicsError } = await access.supabase.from("review_topics").insert(topics);
      if (topicsError) throw topicsError;
    }

    return NextResponse.json({
      inserted: inserted?.length ?? 0,
      duplicates: textReviews.length - (inserted?.length ?? 0),
      urgent: (inserted ?? []).filter((row) => analysisByHash.get(row.text_hash)?.urgency === "high").length,
    });
  } catch {
    return NextResponse.json({ error: "We couldn’t import these Google reviews. Check the connection and try again." }, { status: 502 });
  }
}
