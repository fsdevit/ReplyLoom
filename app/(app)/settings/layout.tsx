import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export default async function SettingsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: businesses, error: businessError } = await supabase.from("businesses").select("id").eq("owner_id", user.id).limit(1);
  if (businessError) throw new Error("We couldn’t verify your workspace permissions.");
  if (!businesses?.length) {
    const admin = createSupabaseAdminClient();
    const { data: memberships, error: membershipError } = await admin
      .from("team_members")
      .select("id")
      .eq("user_id", user.id)
      .eq("role", "manager")
      .eq("status", "active")
      .limit(1);
    if (membershipError) throw new Error("We couldn’t verify your workspace permissions.");
    if (memberships?.length) redirect("/inbox");
  }
  return children;
}
