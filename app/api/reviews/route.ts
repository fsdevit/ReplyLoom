import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { loadInboxPage } from "@/lib/reviews/inbox-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const querySchema = z.object({
  status: z.enum(["needs_reply", "replied", "flagged"]).default("needs_reply"),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
}).strict();

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = querySchema.safeParse({
      status: url.searchParams.get("status") ?? undefined,
      offset: url.searchParams.get("offset") ?? undefined,
    });
    if (!parsed.success) return NextResponse.json({ error: "Choose a valid inbox page." }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to view your reviews." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`review-list:${user.id}`, user.id), { limit: 120, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve loaded several inbox pages recently. Please wait and try again." }, { status: 429 });
    const page = await loadInboxPage(supabase, parsed.data.status, parsed.data.offset);
    return NextResponse.json(page);
  } catch {
    return NextResponse.json({ error: "We couldn’t load this inbox page. Check your connection and try again." }, { status: 500 });
  }
}
