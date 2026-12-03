import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey, requestIp } from "@/lib/ratelimit";
import { sendTeamInvitationEmail } from "@/lib/resend";
import { getServerEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { assertPlanFeature, PlanLimitError } from "@/lib/plans";

const inviteSchema = z.object({
  businessId: z.string().uuid(),
  email: z.string().trim().email("Enter a valid email address.").max(254).transform((email) => email.toLowerCase()),
}).strict();

export async function POST(request: Request) {
  try {
    const ipLimit = await checkRateLimit(rateLimitKey("team-invite-ip", requestIp(request)), { limit: 15, window: "1 h" });
    if (!ipLimit.success) {
      return NextResponse.json(
        { error: "Too many invitations have been requested from this network. Please wait and try again." },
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
    return NextResponse.json({ error: "Send the invitation details as JSON." }, { status: 400 });
  }
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the invitation details." }, { status: 400 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Log in to invite a team member." }, { status: 401 });

    const limit = await checkRateLimit(rateLimitKey(`team-invite:${user.id}`, requestIp(request)), { limit: 5, window: "1 h" });
    if (!limit.success) {
      return NextResponse.json(
        { error: "You’ve sent several invitations recently. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }

    const { businessId, email } = parsed.data;
    const { data: business, error: businessError } = await supabase
      .from("businesses")
      .select("id, name")
      .eq("id", businessId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (businessError) throw businessError;
    if (!business) return NextResponse.json({ error: "Only a business owner can invite team members." }, { status: 403 });
    try {
      await assertPlanFeature(user.id, "team");
    } catch (error) {
      if (error instanceof PlanLimitError) {
        return NextResponse.json({ code: error.code, error: error.message }, { status: 403 });
      }
      throw error;
    }
    if (user.email?.toLowerCase() === email) {
      return NextResponse.json({ error: "That email belongs to your account already." }, { status: 400 });
    }

    const { data: existing, error: existingError } = await supabase
      .from("team_members")
      .select("id, status")
      .eq("business_id", businessId)
      .eq("email", email)
      .maybeSingle();
    if (existingError) throw existingError;
    if (existing?.status === "active") {
      return NextResponse.json({ error: "That person is already a team member." }, { status: 409 });
    }

    const invitation = existing
      ? { data: existing, error: null }
      : await supabase
        .from("team_members")
        .insert({ business_id: businessId, email, role: "manager", status: "invited" })
        .select("id")
        .single();
    if (invitation.error || !invitation.data) throw invitation.error ?? new Error("Could not save the invitation.");

    const env = getServerEnv();
    if (!env.NEXT_PUBLIC_SITE_URL) throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");
    const acceptPath = `/team/accept?invite=${encodeURIComponent(invitation.data.id)}`;
    const callback = new URL("/auth/callback", env.NEXT_PUBLIC_SITE_URL);
    callback.searchParams.set("next", acceptPath);
    const admin = createSupabaseAdminClient();
    const inviteLink = await admin.auth.admin.generateLink({
      type: "invite",
      email,
      options: { redirectTo: callback.toString(), data: { business_id: businessId, role: "manager" } },
    });

    let actionLink = inviteLink.data?.properties?.action_link;
    if (inviteLink.error || !actionLink) {
      const signInLink = await admin.auth.admin.generateLink({
        type: "magiclink",
        email,
        options: { redirectTo: callback.toString() },
      });
      if (signInLink.error || !signInLink.data?.properties?.action_link) {
        throw new Error("We couldn’t create a secure invitation link for that email address.");
      }
      actionLink = signInLink.data.properties.action_link;
    }

    await sendTeamInvitationEmail({ to: email, businessName: business.name, invitationUrl: actionLink });
    return NextResponse.json({ success: true, message: `Invitation sent to ${email}.` });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const isSetupError = message.includes("not configured");
    return NextResponse.json(
      { error: isSetupError ? message : "We couldn’t send the invitation. Check the email settings and try again." },
      { status: isSetupError ? 503 : 502 },
    );
  }
}
