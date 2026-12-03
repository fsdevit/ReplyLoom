import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const acceptSchema = z.object({ inviteId: z.string().uuid() }).strict();

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("team-accept-ip", requestIp(request)), { limit: 15, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json(
        { error: "Too many acceptance attempts have come from this network. Please wait and try again." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfter) } },
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json(
      { error: message.includes("not configured") ? message : "Invitations are temporarily unavailable. Try again later." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The invitation link is invalid. Open the link from your email again." }, { status: 400 });
  }
  const parsed = acceptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "The invitation link is invalid. Open the link from your email again." }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user || !user.email) return NextResponse.json({ error: "Log in with the invited email address to accept." }, { status: 401 });

    const limit = await checkRateLimit(rateLimitKey(`team-accept:${user.id}`, requestIp(request)), { limit: 5, window: "1 h" });
    if (!limit.success) {
      return NextResponse.json(
        { error: "You’ve tried this action several times. Please wait and try again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: invitation, error: invitationError } = await admin
      .from("team_members")
      .select("id, email, status, user_id")
      .eq("id", parsed.data.inviteId)
      .maybeSingle();
    if (invitationError) throw invitationError;
    if (invitation?.status === "active" && invitation.user_id === user.id) {
      return NextResponse.json({ success: true });
    }
    if (!invitation || invitation.status !== "invited") {
      return NextResponse.json({ error: "This invitation is no longer available. Ask the owner to send a new one." }, { status: 404 });
    }
    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json({ error: "Sign in with the email address that received this invitation." }, { status: 403 });
    }

    const { error: updateError } = await admin
      .from("team_members")
      .update({ user_id: user.id, status: "active" })
      .eq("id", invitation.id)
      .eq("email", user.email.toLowerCase())
      .eq("status", "invited");
    if (updateError) throw updateError;
    const { data: accepted, error: acceptedError } = await admin
      .from("team_members")
      .select("id")
      .eq("id", invitation.id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();
    if (acceptedError) throw acceptedError;
    if (!accepted) return NextResponse.json({ error: "This invitation changed before it could be accepted. Ask the owner to send a new one." }, { status: 409 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "We couldn’t accept this invitation. Try again or ask the owner to resend it." }, { status: 500 });
  }
}
