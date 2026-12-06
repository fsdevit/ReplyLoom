"use client";

import { useMemo, useState } from "react";
import { Check, Clipboard, ShieldCheck, TriangleAlert } from "lucide-react";
import { Badge, Button, Textarea } from "@/components/ui";
import { checkReplyDraft, getDraftWordCount } from "@/lib/replies/check-draft";

export function ReplyChecker() {
  const [reply, setReply] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const checks = useMemo(() => checkReplyDraft(reply), [reply]);
  const reviewCount = checks.filter((check) => check.status === "review").length;

  async function copyReply() {
    try {
      await navigator.clipboard.writeText(reply);
      setCopyMessage("Reply copied.");
    } catch {
      setCopyMessage("Copy is unavailable in this browser. Select the reply text and copy it manually.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="rounded-card border border-border bg-background p-5 shadow-soft sm:p-7" aria-labelledby="reply-checker-input">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-dark dark:text-amber-300">
            <ShieldCheck aria-hidden="true" className="size-5" />
          </div>
          <div>
            <h2 id="reply-checker-input" className="font-display text-xl font-semibold">Check a draft on this device</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Your text stays in this browser. This tool does not send or save it.</p>
          </div>
        </div>
        <label className="mt-6 block text-sm font-medium" htmlFor="reply-to-check">Your reply draft</label>
        <Textarea
          autoComplete="off"
          className="mt-2 min-h-48"
          id="reply-to-check"
          maxLength={5000}
          onChange={(event) => {
            setReply(event.target.value);
            setCopyMessage("");
          }}
          placeholder="Paste or write a reply to check it before posting."
          value={reply}
        />
        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
          <span>{getDraftWordCount(reply)} words</span>
          <span>{reply.length}/5,000 characters</span>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button disabled={!reply.trim()} onClick={copyReply} type="button">
            <Clipboard aria-hidden="true" className="size-4" /> Copy reply
          </Button>
          {copyMessage && <p aria-live="polite" className="text-sm text-muted">{copyMessage}</p>}
        </div>
      </section>

      <section className="rounded-card border border-border bg-background p-5 shadow-soft sm:p-7" aria-labelledby="reply-checker-results">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="reply-checker-results" className="font-display text-xl font-semibold">Review checklist</h2>
            <p className="mt-2 text-sm leading-6 text-muted">These simple checks are prompts, not a safety guarantee.</p>
          </div>
          {reply.trim() && (
            <Badge className={reviewCount ? "bg-amber-100 text-amber-950 dark:bg-amber-300/20 dark:text-amber-200" : "bg-green-100 text-green-900 dark:bg-green-300/15 dark:text-green-200"}>
              {reviewCount ? `${reviewCount} to review` : "No automatic flags"}
            </Badge>
          )}
        </div>
        <ul className="mt-5 space-y-3">
          {checks.map((check) => {
            const needsReview = check.status === "review";
            const Icon = needsReview ? TriangleAlert : Check;
            return (
              <li className="flex gap-3 rounded-control border border-border p-3" key={check.id}>
                <Icon aria-hidden="true" className={`mt-0.5 size-5 shrink-0 ${needsReview ? "text-amber-700 dark:text-amber-300" : "text-green-700 dark:text-green-300"}`} />
                <div>
                  <p className="text-sm font-semibold">{check.label}{needsReview ? " — check this" : " — looks okay"}</p>
                  <p className="mt-1 text-sm leading-6 text-muted">{check.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 border-t border-border pt-4 text-sm leading-6 text-muted">
          Always verify the reply’s facts, tone, privacy, and any promises yourself. This checker cannot understand the full context or replace professional advice.
        </p>
      </section>
    </div>
  );
}
