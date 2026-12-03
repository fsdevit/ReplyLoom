"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Card } from "@/components/ui";

const templates = [
  { title: "Thanking a happy customer", situation: "Positive review", text: "Thank you for taking the time to share this. We’re glad you enjoyed [specific detail they mentioned], and we appreciate your visit." },
  { title: "Thanking a returning guest", situation: "Positive review", text: "Thank you for coming back and for sharing your feedback. We’re pleased to hear that [specific detail] made this visit a good one." },
  { title: "Recognizing a team member", situation: "Positive review", text: "Thank you for your kind words. We’re glad [specific service detail] stood out, and we’ll share your feedback with our team." },
  { title: "Responding to a mixed review", situation: "Mixed feedback", text: "Thank you for the thoughtful feedback. We’re glad [positive detail] worked well, and we’re sorry [specific concern] affected your experience." },
  { title: "Acknowledging a long wait", situation: "Service concern", text: "Thank you for letting us know. We’re sorry the wait was longer than expected and understand how that affected your visit. We’ll review your feedback with our team." },
  { title: "Addressing a cleanliness concern", situation: "Facility concern", text: "We’re sorry the space did not meet your expectations. Thank you for bringing this to our attention; we’ll review your feedback with the team." },
  { title: "Responding to a service complaint", situation: "Service concern", text: "We’re sorry your experience fell short. Thank you for telling us what happened. If you’re comfortable, please contact our team directly so we can learn more." },
  { title: "Replying to a one-star review", situation: "Negative review", text: "We’re sorry to hear that your experience was disappointing. Thank you for sharing this. Please contact our team directly if you’re willing to continue the conversation privately." },
  { title: "Clarifying a misunderstanding", situation: "Negative review", text: "Thank you for sharing your perspective. We’re sorry this was frustrating. We’d like to understand your concern better; please contact our team directly." },
  { title: "Handling feedback with no written detail", situation: "Rating only", text: "Thank you for leaving a rating. We value the feedback and would welcome the chance to learn more about your experience." },
  { title: "Responding to a safety concern", situation: "Sensitive concern", text: "Thank you for bringing this serious concern to our attention. We’re sorry for the experience you described. Please contact our team directly so we can understand more." },
  { title: "Closing a thoughtful reply", situation: "Follow-up", text: "Thank you again for taking the time to share your feedback. We appreciate the opportunity to learn from it." },
] as const;

export function ReviewTemplates() {
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState("");

  async function copy(title: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyError("");
      setCopied(title);
      window.setTimeout(() => setCopied((current) => current === title ? "" : current), 1800);
    } catch (error) {
      setCopied("");
      setCopyError(error instanceof Error ? "Your browser could not copy this text. Select it and copy it manually." : "Your browser could not copy this text.");
    }
  }

  return (
    <>
      <p className="sr-only" aria-live="polite">{copied ? `Copied ${copied}` : ""}</p>
      {copyError && <p className="mb-4 rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{copyError}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {templates.map((template) => (
          <Card className="flex flex-col p-5 sm:p-6" key={template.title}>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-dark dark:text-amber-300">{template.situation}</p>
            <h2 className="mt-2 text-lg font-semibold">{template.title}</h2>
            <p className="mt-3 flex-1 text-sm leading-7 text-muted">{template.text}</p>
            <button
              aria-label={`${copied === template.title ? "Copied" : "Copy template"}: ${template.title}`}
              className="mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              onClick={() => void copy(template.title, template.text)}
              type="button"
            >
              {copied === template.title ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
              {copied === template.title ? "Copied" : "Copy template"}
            </button>
          </Card>
        ))}
      </div>
    </>
  );
}
