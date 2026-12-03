import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TeamSettings } from "@/components/app/team-settings";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPlan } from "@/lib/plans";

export const metadata: Metadata = { title: "Team", robots: { index: false, follow: false } };

export default async function TeamPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: businesses, error } = await supabase
    .from("businesses")
    .select("id, name")
    .eq("owner_id", user.id)
    .order("created_at");
  if (error) {
    return <p role="alert" className="rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger">We couldn’t load your team settings. Refresh the page and try again.</p>;
  }
  const businessIds = (businesses ?? []).map((business) => business.id);
  if (!businessIds.length) redirect("/inbox");
  const { data: members, error: memberError } = businessIds.length
    ? await supabase.from("team_members").select("id, business_id, email, role, status, created_at").in("business_id", businessIds).order("created_at")
    : { data: [], error: null };
  if (memberError) {
    return <p role="alert" className="rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger">We couldn’t load your team members. Refresh the page and try again.</p>;
  }

  const plan = await getPlan(user.id);
  return <TeamSettings canManageTeam={plan.team} businesses={businesses ?? []} members={members ?? []} />;
}
