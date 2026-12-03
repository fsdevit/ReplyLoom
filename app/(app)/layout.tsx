import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AppShell } from "@/components/app/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const [{ data: profile }, { data: ownedBusinesses }] = await Promise.all([
    supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle(),
    supabase.from("businesses").select("id").eq("owner_id", user.id),
  ]);
  const admin = createSupabaseAdminClient();
  const { data: memberships, error: membershipError } = await admin.from("team_members").select("id")
    .eq("user_id", user.id).eq("role", "manager").eq("status", "active").limit(1);
  if (membershipError) throw new Error("We couldn’t verify your workspace role.");
  const role = (ownedBusinesses ?? []).length === 0 && (memberships ?? []).length > 0 ? "manager" : "owner";

  return (
    <AppShell email={user.email ?? ""} fullName={profile?.full_name ?? ""} role={role}>
      {children}
    </AppShell>
  );
}
