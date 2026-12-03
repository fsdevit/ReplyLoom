import { NextResponse } from "next/server";
import { z } from "zod";
import { generateReplyVariants } from "@/lib/ai";
import { type ReplyPromptInput, type ReplyToneProfile } from "@/lib/replies/prompt";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { assertCanGenerateReply, PlanLimitError } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const paramsSchema = z.object({ id: z.string().uuid() });
const instructionSchema = z.object({
  instruction: z.enum(["warmer", "shorter", "formal", "regenerate"]).optional(),
}).strict();

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  let reservedForUser: string | null = null;
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("reply-generate-ip", requestIp(request)), { limit: 30, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json({ error: "Too many reply requests came from this network. Please wait and try again." }, {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfter) },
      });
    }

    let body: unknown = {};
    const rawBody = await request.text();
    if (rawBody.trim()) {
      try {
        body = JSON.parse(rawBody) as unknown;
      } catch {
        return NextResponse.json({ error: "Send valid reply options as JSON." }, { status: 400 });
      }
    }
    const parsedBody = instructionSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json({ error: "Choose a valid reply adjustment and try again." }, { status: 400 });
    }

    const parsedParams = paramsSchema.safeParse(await context.params);
    if (!parsedParams.success) return NextResponse.json({ error: "This review link is not valid." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Log in to generate a reply." }, { status: 401 });

    const userLimit = await checkRateLimit(rateLimitKey(`reply-generate-user:${user.id}`, user.id), { limit: 20, window: "1 h" });
    if (!userLimit.success) {
      return NextResponse.json({ error: "You’ve generated several replies recently. Please wait before trying again." }, {
        status: 429,
        headers: { "Retry-After": String(userLimit.retryAfter) },
      });
    }

    const { data: review, error: reviewError } = await supabase
      .from("reviews")
      .select("id, location_id, author, rating, text, language")
      .eq("id", parsedParams.data.id)
      .maybeSingle();
    if (reviewError) throw reviewError;
    if (!review) return NextResponse.json({ error: "We couldn’t find that review in your workspace." }, { status: 404 });

    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("id, business_id")
      .eq("id", review.location_id)
      .maybeSingle();
    if (locationError) throw locationError;
    if (!location) return NextResponse.json({ error: "You don’t have access to this review’s location." }, { status: 403 });

    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id, owner_id, type")
      .eq("id", location.business_id)
      .maybeSingle();
    if (businessError) throw businessError;
    if (!business) return NextResponse.json({ error: "We couldn’t find this business. Refresh the page and try again." }, { status: 404 });

    const plan = await assertCanGenerateReply(business.owner_id);

    const { data: toneProfile, error: toneError } = await supabase
      .from("tone_profiles")
      .select("tone, do_list, dont_list, signature, owner_name, sample_replies, default_length")
      .eq("business_id", business.id)
      .maybeSingle();
    if (toneError) throw toneError;
    if (!toneProfile) {
      return NextResponse.json({ error: "Complete your tone profile in setup before generating a reply." }, { status: 409 });
    }

    const admin = createSupabaseAdminClient();
    const { data: reservations, error: reservationError } = await admin.rpc("reserve_reply_usage", {
      target_user_id: business.owner_id,
      limit_for_user: plan.repliesPerMonth,
    });
    if (reservationError) throw reservationError;
    const reservation = reservations?.[0];
    if (!reservation) throw new Error("Usage reservation did not return a result.");
    if (!reservation.allowed) {
      return NextResponse.json({
        code: "reply_limit_reached",
        error: "You’ve used all 5 replies on the Free plan this month. Upgrade your plan to keep generating replies.",
        repliesGenerated: reservation.replies_generated,
        monthlyLimit: reservation.monthly_limit,
      }, { status: 429 });
    }
    reservedForUser = business.owner_id;

    const { data: recentReviews, error: recentReviewsError } = await supabase
      .from("reviews")
      .select("id")
      .eq("location_id", location.id)
      .order("created_at", { ascending: false })
      .limit(25);
    if (recentReviewsError) throw recentReviewsError;
    const recentReviewIds = (recentReviews ?? []).map((item) => item.id);
    let previousOpenings: string[] = [];
    if (recentReviewIds.length > 0) {
      const { data: recentDrafts, error: recentDraftsError } = await supabase
        .from("reply_drafts")
        .select("body")
        .in("review_id", recentReviewIds)
        .order("created_at", { ascending: false })
        .limit(20);
      if (recentDraftsError) throw recentDraftsError;
      previousOpenings = (recentDrafts ?? [])
        .map((draft) => draft.body.trim().split(/[.!?]\s/u, 1)[0]?.slice(0, 100) ?? "")
        .filter(Boolean);
    }

    const promptInput: ReplyPromptInput = {
      review: review.text,
      rating: review.rating,
      language: review.language,
      businessType: business.type,
      toneProfile: {
        ...toneProfile,
        sample_replies: plan.toneTraining ? toneProfile.sample_replies : [],
      } as ReplyToneProfile,
      previousOpenings,
      instruction: parsedBody.data.instruction ?? "regenerate",
    };
    const generated = await generateReplyVariants(promptInput);
    const drafts = generated.variants.map((reply, index) => ({
      review_id: review.id,
      variant: index + 1,
      body: reply,
      chosen: false,
      marked_published_at: null,
    }));
    const { error: saveError } = await supabase
      .from("reply_drafts")
      .upsert(drafts, { onConflict: "review_id,variant" });
    if (saveError) throw saveError;

    reservedForUser = null;
    return NextResponse.json({ variants: generated.variants, repliesGenerated: reservation.replies_generated, monthlyLimit: reservation.monthly_limit });
  } catch (error) {
    if (reservedForUser) {
      try {
        const admin = createSupabaseAdminClient();
        await admin.rpc("release_reply_usage", { target_user_id: reservedForUser });
      } catch {
        return NextResponse.json({ error: "The reply could not be saved and the usage count could not be updated. Contact support before trying again." }, { status: 500 });
      }
    }
    const message = error instanceof Error ? error.message : "";
    if (error instanceof PlanLimitError) {
      return NextResponse.json({ code: error.code, error: message }, { status: 429 });
    }
    if (message.includes("not configured")) {
      return NextResponse.json({ error: message }, { status: 503 });
    }
    return NextResponse.json({ error: "We couldn’t generate these replies. Check your connection and try again." }, { status: 502 });
  }
}
