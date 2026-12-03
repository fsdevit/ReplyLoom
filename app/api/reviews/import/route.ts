import { NextResponse } from "next/server";
import { z } from "zod";
import { triageReviews } from "@/lib/ai";
import { createReviewDedupeHash } from "@/lib/reviews/dedupe";
import { detectReviewLanguage } from "@/lib/reviews/language";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}, "Enter a valid review date.");

const reviewSchema = z.object({
  author: z.string().trim().max(200).default(""),
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().max(5000),
  reviewDate: dateSchema.optional(),
}).strict();

const importSchema = z.object({
  locationId: z.string().uuid(),
  source: z.enum(["paste", "csv"]),
  reviews: z.array(reviewSchema).min(1).max(100),
}).strict();

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("reviews-import-ip", requestIp(request)), { limit: 20, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json({ error: "Too many review imports came from this network. Please wait and try again." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfter) },
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Send the review details as JSON." }, { status: 400 });
    }
    const parsed = importSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the review details and try again." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Log in to add reviews." }, { status: 401 });
    const userLimit = await checkRateLimit(rateLimitKey(`reviews-import-user:${user.id}`, user.id), { limit: 15, window: "1 h" });
    if (!userLimit.success) {
      return NextResponse.json({ error: "You’ve imported several batches recently. Please wait before trying again." }, {
        status: 429,
        headers: { "Retry-After": String(userLimit.retryAfter) },
      });
    }

    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("id, business_id")
      .eq("id", parsed.data.locationId)
      .maybeSingle();
    if (locationError) throw locationError;
    if (!location) return NextResponse.json({ error: "Choose a location in your workspace." }, { status: 404 });

    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("owner_id")
      .eq("id", location.business_id)
      .maybeSingle();
    if (businessError) throw businessError;
    if (!business || business.owner_id !== user.id) {
      return NextResponse.json({ error: "Only a business owner can import reviews." }, { status: 403 });
    }

    const triage = await triageReviews(parsed.data.reviews.map(({ rating, text }) => ({ rating, text })));
    const rows = parsed.data.reviews.map((review, index) => {
      const author = review.author.trim();
      const reviewDate = review.reviewDate ?? new Date().toISOString().slice(0, 10);
      const analysis = triage[index];
      return {
        location_id: location.id,
        author,
        rating: review.rating,
        text: review.text.trim(),
        language: detectReviewLanguage(review.text),
        review_date: `${reviewDate}T00:00:00.000Z`,
        source: parsed.data.source,
        text_hash: createReviewDedupeHash(author, reviewDate, review.text),
        sentiment: analysis.sentiment,
        urgency: analysis.urgency,
        urgency_reason: analysis.urgencyReason,
        status: analysis.urgency === "high" ? "flagged" as const : "needs_reply" as const,
      };
    });

    const distinctRows = [...new Map(rows.map((row) => [row.text_hash, row])).values()];
    const { data: inserted, error: insertError } = await supabase
      .from("reviews")
      .upsert(distinctRows, { onConflict: "location_id,text_hash", ignoreDuplicates: true })
      .select("id, language, text_hash");
    if (insertError) throw insertError;

    const triageByHash = new Map(rows.map((row, index) => [row.text_hash, triage[index]]));
    const topicRows = (inserted ?? []).flatMap((review) => (triageByHash.get(review.text_hash)?.topics ?? []).map((topic) => ({
      review_id: review.id,
      topic: topic.topic,
      sentiment: topic.sentiment,
    })));
    if (topicRows.length) {
      const { error: topicsError } = await supabase.from("review_topics").insert(topicRows);
      if (topicsError) throw topicsError;
    }

    const insertedCount = inserted?.length ?? 0;
    const languageCounts = (inserted ?? []).reduce<Record<string, number>>((counts, review) => {
      counts[review.language] = (counts[review.language] ?? 0) + 1;
      return counts;
    }, {});
    return NextResponse.json({
      success: true,
      inserted: insertedCount,
      duplicates: parsed.data.reviews.length - insertedCount,
      languageCounts,
      urgent: (inserted ?? []).filter((review) => triageByHash.get(review.text_hash)?.urgency === "high").length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const setupError = message.includes("not configured");
    return NextResponse.json(
      { error: setupError ? message : "We couldn’t import these reviews. Check your connection and try again." },
      { status: setupError ? 503 : 500 },
    );
  }
}
