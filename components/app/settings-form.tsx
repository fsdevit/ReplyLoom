"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Download, LoaderCircle, Trash2 } from "lucide-react";
import { z } from "zod";
import { Button, Input, Label, Select } from "@/components/ui";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/interactive";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(100),
  language: z.enum(["en", "es", "fr", "de", "it", "pt", "ja"]),
});
const emailSchema = z.string().trim().email("Enter a valid email address.").max(254);
const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128);
const notificationSchema = z.object({
  urgent_alerts: z.boolean().default(true),
  monthly_reports: z.boolean().default(true),
  google_updates: z.boolean().default(false),
  unanswered_reminders: z.boolean().default(true),
});
type Notifications = z.infer<typeof notificationSchema>;

export function SettingsForm({
  email,
  fullName,
  language,
  notificationPreferences,
}: {
  email: string;
  fullName: string;
  language: string;
  notificationPreferences: unknown;
}) {
  const router = useRouter();
  const [name, setName] = useState(fullName);
  const [preferredLanguage, setPreferredLanguage] = useState(
    ["en", "es", "fr", "de", "it", "pt", "ja"].includes(language) ? language : "en",
  );
  const initialNotifications = notificationSchema.safeParse(notificationPreferences);
  const [notifications, setNotifications] = useState<Notifications>(
    initialNotifications.success ? initialNotifications.data : {
      urgent_alerts: true,
      monthly_reports: true,
      google_updates: false,
      unanswered_reminders: true,
    },
  );
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deleteWord, setDeleteWord] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState("");

  function feedback(errorText: string, successText = "") {
    setError(errorText);
    setSuccess(successText);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    feedback("");
    const parsed = profileSchema.safeParse({ fullName: name, language: preferredLanguage });
    const prefs = notificationSchema.safeParse(notifications);
    if (!parsed.success || !prefs.success) {
      feedback(parsed.success ? "Choose valid notification preferences." : parsed.error.issues[0]?.message ?? "Check your profile details.");
      return;
    }
    setLoading("profile");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError ?? new Error("Your session has ended.");
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: parsed.data.fullName,
          language: parsed.data.language,
          notification_preferences: prefs.data,
        })
        .eq("id", user.id);
      if (updateError) throw updateError;
      feedback("", "Your profile settings have been saved.");
      router.refresh();
    } catch {
      feedback("We couldn’t save your profile. Check your connection and try again.");
    } finally {
      setLoading("");
    }
  }

  async function updateEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    feedback("");
    const parsed = emailSchema.safeParse(newEmail);
    if (!parsed.success) {
      feedback(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }
    setLoading("email");
    try {
      const { error: updateError } = await createSupabaseBrowserClient().auth.updateUser({ email: parsed.data });
      if (updateError) throw updateError;
      setNewEmail("");
      feedback("", "Check both your current and new inbox to confirm the email change.");
    } catch {
      feedback("We couldn’t change your email. Check the address and try again.");
    } finally {
      setLoading("");
    }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    feedback("");
    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) {
      feedback(parsed.error.issues[0]?.message ?? "Choose a valid password.");
      return;
    }
    setLoading("password");
    try {
      const { error: updateError } = await createSupabaseBrowserClient().auth.updateUser({ password: parsed.data });
      if (updateError) throw updateError;
      setNewPassword("");
      feedback("", "Your password has been updated.");
    } catch {
      feedback("We couldn’t update your password. Check your connection and try again.");
    } finally {
      setLoading("");
    }
  }

  async function exportData() {
    feedback("");
    setLoading("export");
    try {
      const response = await fetch("/api/account/export", { method: "GET" });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error || "We couldn’t export your data. Try again.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "replymosaic-account-export.json";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      feedback("", "Your data export has been downloaded.");
    } catch (exportError) {
      feedback(exportError instanceof Error ? exportError.message : "We couldn’t export your data. Try again.");
    } finally {
      setLoading("");
    }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    feedback("");
    setDeleteError("");
    if (deleteWord !== "DELETE") {
      setDeleteError("Type DELETE exactly to confirm account deletion.");
      return;
    }
    setLoading("delete");
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteWord }),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || "We couldn’t delete your account. Try again.");
      await createSupabaseBrowserClient().auth.signOut();
      router.replace("/");
      router.refresh();
    } catch (deleteError) {
      setDeleteError(deleteError instanceof Error ? deleteError.message : "We couldn’t delete your account. Try again.");
    } finally {
      setLoading("");
    }
  }

  const busy = loading !== "";
  return (
    <div className="space-y-6">
      {(error || success) && <p role={error ? "alert" : "status"} className={`rounded-control border p-3 text-sm ${error ? "border-danger/30 bg-danger/5 text-danger" : "border-success/30 bg-success/5 text-success"}`}>{error || success}</p>}

      <section className="rounded-card border border-border bg-background p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">Profile</h2>
        <form className="mt-5 space-y-4" onSubmit={saveProfile}>
          <div className="space-y-2"><Label htmlFor="profile-name">Full name</Label><Input autoComplete="name" id="profile-name" maxLength={100} onChange={(event) => setName(event.target.value)} required value={name} /></div>
          <div className="space-y-2">
            <Label htmlFor="profile-language">Preferred language</Label>
            <Select id="profile-language" onChange={(event) => setPreferredLanguage(event.target.value)} value={preferredLanguage}>
              <option value="en">English</option><option value="es">Spanish</option><option value="fr">French</option><option value="de">German</option><option value="it">Italian</option><option value="pt">Portuguese</option><option value="ja">Japanese</option>
            </Select>
          </div>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Email notifications</legend>
            <label className="flex min-h-11 items-center gap-3 text-sm"><input checked={notifications.urgent_alerts} className="size-4 accent-amber-500" onChange={(event) => setNotifications({ ...notifications, urgent_alerts: event.target.checked })} type="checkbox" />Urgent review alerts</label>
            <label className="flex min-h-11 items-center gap-3 text-sm"><input checked={notifications.monthly_reports} className="size-4 accent-amber-500" onChange={(event) => setNotifications({ ...notifications, monthly_reports: event.target.checked })} type="checkbox" />Monthly reports</label>
            <label className="flex min-h-11 items-center gap-3 text-sm"><input checked={notifications.unanswered_reminders} className="size-4 accent-amber-500" onChange={(event) => setNotifications({ ...notifications, unanswered_reminders: event.target.checked })} type="checkbox" />Weekly reminders for unanswered reviews</label>
            <label className="flex min-h-11 items-center gap-3 text-sm"><input checked={notifications.google_updates} className="size-4 accent-amber-500" onChange={(event) => setNotifications({ ...notifications, google_updates: event.target.checked })} type="checkbox" />Google connection availability updates</label>
          </fieldset>
          <Button disabled={busy} type="submit">{loading === "profile" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Save changes</Button>
        </form>
      </section>

      <section className="rounded-card border border-border bg-background p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">Login details</h2>
        <p className="mt-2 text-sm text-muted">Current email: <span className="font-medium text-foreground">{email}</span></p>
        <form className="mt-5 space-y-3" onSubmit={updateEmail}>
          <div className="space-y-2"><Label htmlFor="new-email">Change email address</Label><Input autoComplete="email" id="new-email" onChange={(event) => setNewEmail(event.target.value)} placeholder="name@example.com" type="email" value={newEmail} /></div>
          <Button disabled={busy || !newEmail} type="submit" variant="outline">{loading === "email" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Change email</Button>
        </form>
        <form className="mt-6 space-y-3 border-t border-border pt-5" onSubmit={updatePassword}>
          <div className="space-y-2"><Label htmlFor="new-account-password">New password</Label><Input autoComplete="new-password" id="new-account-password" minLength={8} onChange={(event) => setNewPassword(event.target.value)} type="password" value={newPassword} /></div>
          <Button disabled={busy || !newPassword} type="submit" variant="outline">{loading === "password" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Change password</Button>
        </form>
      </section>

      <section className="rounded-card border border-border bg-background p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">Your data</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Download a copy of your profile, businesses, locations, reviews, and reply drafts.</p>
        <Button className="mt-4" disabled={busy} onClick={exportData} type="button" variant="outline">{loading === "export" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Download aria-hidden="true" className="size-4" />}Export my data</Button>
      </section>

      <section className="rounded-card border border-danger/30 bg-background p-5 sm:p-6">
        <div className="flex gap-3">
          <AlertTriangle aria-hidden="true" className="mt-1 size-5 shrink-0 text-danger" />
          <div>
            <h2 className="font-display text-xl font-semibold">Delete account</h2>
            <p className="mt-2 text-sm leading-6 text-muted">This permanently deletes your account and its data. Any active paid subscription will be canceled first.</p>
            <Dialog onOpenChange={(open) => {
              setDeleteDialogOpen(open);
              if (!open) {
                setDeleteWord("");
                setDeleteError("");
              }
            }} open={deleteDialogOpen}>
              <DialogTrigger asChild>
                <button className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-control bg-danger px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-55" disabled={busy} type="button">
                  <Trash2 aria-hidden="true" className="size-4" />Delete account
                </button>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>Delete your ReplyMosaic account?</DialogTitle>
                <DialogDescription>This permanently removes your account and its data. Any active paid subscription will be canceled first. This cannot be undone.</DialogDescription>
                <form className="mt-6 space-y-4" onSubmit={deleteAccount}>
                  <div className="space-y-2">
                    <Label htmlFor="delete-confirmation">Type DELETE to confirm</Label>
                    <Input autoComplete="off" id="delete-confirmation" onChange={(event) => setDeleteWord(event.target.value)} value={deleteWord} />
                  </div>
                  {deleteError && <p role="alert" className="text-sm text-danger">{deleteError}</p>}
                  <div className="flex flex-wrap justify-end gap-3">
                    <DialogClose asChild>
                      <button className="inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" onClick={() => setDeleteWord("")} type="button">Keep my account</button>
                    </DialogClose>
                    <Button className="bg-danger text-white hover:bg-red-700" disabled={busy || deleteWord !== "DELETE"} type="submit">
                      {loading === "delete" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Trash2 aria-hidden="true" className="size-4" />}
                      Delete my account
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </section>
    </div>
  );
}
