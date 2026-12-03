import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/app/settings-form";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings", robots: { index: false, follow: false } };

export default async function SettingsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, language, notification_preferences")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-2 text-muted">Manage your profile, login details, and account data.</p>
        <Link className="mt-4 inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" href="/settings/billing">Manage billing</Link>
      </header>
      {error || !profile ? (
        <p role="alert" className="rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          We couldn’t load your profile. Check that the database migration is applied, then refresh this page.
        </p>
      ) : (
        <SettingsForm
          email={user.email ?? ""}
          fullName={profile.full_name}
          language={profile.language}
          notificationPreferences={profile.notification_preferences}
        />
      )}
    </div>
  );
}
