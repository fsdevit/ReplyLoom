import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { saveChosenReply } from "@/lib/replies/persistence";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  variant: z.number().int().min(1).max(3),
  body: z.string().trim().min(1).max(1200),
}).strict();

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const parsedId = z.string().uuid().safeParse(id);
    if (!parsedId.success) return NextResponse.json({ error: "This review link is not valid." }, { status: 400 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Send the reply details as JSON." }, { status: 400 });
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the reply and try again." }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Log in to mark this reply as posted." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`reply-published:${user.id}`, user.id), { limit: 60, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve updated several reviews recently. Please wait and try again." }, { status: 429 });

    const { data: review, error: reviewError } = await supabase.from("reviews").select("id").eq("id", id).maybeSingle();
    if (reviewError) throw reviewError;
    if (!review) return NextResponse.json({ error: "We couldn’t find that review in your workspace." }, { status: 404 });

    await saveChosenReply(supabase, id, parsed.data.variant, parsed.data.body);
    const { error: updateError } = await supabase.rpc("mark_review_replied", {
      target_review_id: id,
      target_variant: parsed.data.variant,
    });
    if (updateError) throw updateError;

    return NextResponse.json({ success: true, postedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ error: "We couldn’t mark this reply as posted. Check your connection and try again." }, { status: 500 });
  }
}
