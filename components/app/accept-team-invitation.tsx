"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";

export function AcceptTeamInvitation({ inviteId }: { inviteId: string }) {
  const [status, setStatus] = useState<"loading" | "accepted" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!inviteId) {
      setStatus("error");
      setMessage("This invitation link is missing its invitation code. Ask the owner to send a new one.");
      return;
    }
    let cancelled = false;
    fetch("/api/team/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteId }),
    })
      .then(async (response) => {
        const body = await response.json() as { error?: string };
        if (!response.ok) throw new Error(body.error || "We couldn’t accept this invitation.");
        if (!cancelled) setStatus("accepted");
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStatus("error");
          setMessage(error instanceof Error ? error.message : "We couldn’t accept this invitation. Try again.");
        }
      });
    return () => { cancelled = true; };
  }, [inviteId]);

  return (
    <section className="mx-auto max-w-xl rounded-card border border-border bg-background p-6 shadow-soft sm:p-8">
      <h1 className="font-display text-3xl font-semibold">{status === "accepted" ? "You’re on the team" : "Accept your invitation"}</h1>
      {status === "loading" && <p role="status" className="mt-4 flex items-center gap-2 text-sm text-muted"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />Checking your invitation…</p>}
      {status === "error" && <p role="alert" className="mt-4 text-sm leading-6 text-danger">{message}</p>}
      {status === "accepted" && <p role="status" className="mt-4 text-sm leading-6 text-muted">You can now review and approve reply drafts with your team.</p>}
      {status !== "loading" && <Link className="mt-6 inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-5 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href={status === "accepted" ? "/dashboard" : "/login"}>{status === "accepted" ? "Go to your workspace" : "Log in and try again"}</Link>}
    </section>
  );
}
