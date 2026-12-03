import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({ reviewIds: z.array(z.string().uuid()).min(1).max(100) }).strict();

export async function POST(request: Request) {
  try {
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Send the selected reviews as JSON." }, { status: 400 }); }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose at least one valid review to approve." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to approve replies." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`review-bulk-approve:${user.id}`, user.id), { limit: 15, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve approved several batches recently. Please wait and try again." }, { status: 429 });

    const reviewIds = [...new Set(parsed.data.reviewIds)];
    const { data: reviews, error: reviewsError } = await supabase
      .from("reviews")
      .select("id, rating, status")
      .in("id", reviewIds);
    if (reviewsError) throw reviewsError;
    const eligible = (reviews ?? []).filter((review) => review.rating >= 4 && review.status !== "replied");
    const eligibleIds = eligible.map((review) => review.id);
    const { data: chosenDrafts, error: draftsError } = eligibleIds.length
      ? await supabase.from("reply_drafts").select("review_id, variant").eq("chosen", true).in("review_id", eligibleIds)
      : { data: [], error: null };
    if (draftsError) throw draftsError;
    const variantByReview = new Map((chosenDrafts ?? []).map((draft) => [draft.review_id, draft.variant]));

    const approved: string[] = [];
    for (const review of eligible) {
      const variant = variantByReview.get(review.id);
      if (!variant) continue;
      const { error: approveError } = await supabase.rpc("mark_review_replied", {
        target_review_id: review.id,
        target_variant: variant,
      });
      if (approveError) throw approveError;
      approved.push(review.id);
    }

    return NextResponse.json({
      approved: approved.length,
      skipped: reviewIds.length - approved.length,
      approvedIds: approved,
    });
  } catch {
    return NextResponse.json({ error: "We couldn’t approve these replies. Check your connection and try again." }, { status: 500 });
  }
}
