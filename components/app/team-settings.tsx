"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Mail, UserRound } from "lucide-react";
import { z } from "zod";
import { Button, Input, Label, Select } from "@/components/ui";
import Link from "next/link";

const inviteSchema = z.object({
  businessId: z.string().uuid("Choose a business."),
  email: z.string().trim().email("Enter a valid email address.").max(254),
});

type Business = { id: string; name: string };
type TeamMember = { id: string; business_id: string; email: string; role: string; status: string; created_at: string };

export function TeamSettings({ canManageTeam, businesses, members }: { canManageTeam: boolean; businesses: Business[]; members: TeamMember[] }) {
  const [businessId, setBusinessId] = useState(businesses[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const parsed = inviteSchema.safeParse({ businessId, email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the invitation details.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(body.error || "We couldn’t send the invitation.");
      setEmail("");
      setSuccess(body.message ?? "Invitation sent.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We couldn’t send the invitation. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Team</h1>
        <p className="mt-2 text-muted">Invite managers to help review and approve reply drafts. Managers can’t change billing or invite others.</p>
      </header>
      <section className="rounded-card border border-border bg-background p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">Invite a manager</h2>
        {!canManageTeam ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm leading-6 text-muted">Team access is included with Pro and Multi.</p>
            <Link className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href="/pricing">View plans</Link>
          </div>
        ) : businesses.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-muted">Add a business before inviting a team member.</p>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={submit}>
            {businesses.length > 1 && <div className="space-y-2"><Label htmlFor="invite-business">Business</Label><Select id="invite-business" onChange={(event) => setBusinessId(event.target.value)} value={businessId}>{businesses.map((business) => <option key={business.id} value={business.id}>{business.name}</option>)}</Select></div>}
            <div className="space-y-2"><Label htmlFor="invite-email">Manager’s email</Label><Input autoComplete="email" id="invite-email" onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" required type="email" value={email} /></div>
            {(error || success) && <p role={error ? "alert" : "status"} className={`rounded-control p-3 text-sm ${error ? "bg-danger/5 text-danger" : "bg-success/5 text-success"}`}>{error || success}</p>}
            <Button disabled={loading} type="submit">{loading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Mail aria-hidden="true" className="size-4" />}Send invitation</Button>
          </form>
        )}
      </section>
      <section className="rounded-card border border-border bg-background p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold">Team members</h2>
        {members.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-muted">No one has been invited yet. Invite a manager to share review work.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {members.map((member) => (
              <li className="flex items-center justify-between gap-3 py-4 first:pt-0 last:pb-0" key={member.id}>
                <span className="flex min-w-0 items-center gap-3"><UserRound aria-hidden="true" className="size-4 shrink-0 text-muted" /><span className="truncate text-sm font-medium">{member.email}</span></span>
                <span className="shrink-0 rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted">{member.status === "invited" ? "Invitation pending" : "Manager"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
