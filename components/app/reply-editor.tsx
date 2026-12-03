"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Copy, ExternalLink, LoaderCircle, Sparkles } from "lucide-react";
import { Button, Textarea } from "@/components/ui";

type Review = {
  id: string;
  author: string;
  rating: number;
  text: string;
  language: string;
  review_date: string;
  status: "needs_reply" | "replied" | "flagged";
  urgency: "none" | "high";
  source: "paste" | "csv" | "google";
};

export type ReplyDraft = {
  id: string;
  variant: number;
  body: string;
  chosen: boolean;
  created_at: string;
};

type Instruction = "warmer" | "shorter" | "formal" | "regenerate";
type Location = { name: string; googleReviewUrl: string | null };

const instructions: { value: Instruction; label: string }[] = [
  { value: "warmer", label: "Make it warmer" },
  { value: "shorter", label: "Make it shorter" },
  { value: "formal", label: "More formal" },
];

export function ReplyEditor({ drafts, location, review, googleEnabled }: { drafts: ReplyDraft[]; location: Location; review: Review; googleEnabled: boolean }) {
  const router = useRouter();
  const initialDrafts = useMemo(() => [...drafts].sort((a, b) => a.variant - b.variant).map((draft) => draft.body), [drafts]);
  const initialChosen = drafts.find((draft) => draft.chosen)?.variant ?? 1;
  const [variants, setVariants] = useState(initialDrafts);
  const [selectedVariant, setSelectedVariant] = useState(initialChosen);
  const [reply, setReply] = useState(initialDrafts[initialChosen - 1] ?? "");
  const [loadingInstruction, setLoadingInstruction] = useState<Instruction | null>(null);
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const wordCount = reply.trim().split(/\s+/u).filter(Boolean).length;

  async function generate(instruction: Instruction) {
    setErrorMessage("");
    setNotice("");
    setLoadingInstruction(instruction);
    try {
      const response = await fetch(`/api/reviews/${review.id}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction }),
      });
      const result = await response.json() as { error?: string; variants?: string[] };
      if (!response.ok) throw new Error(result.error || "We couldn’t generate replies. Please try again.");
      if (!result.variants || result.variants.length !== 3) throw new Error("We didn’t receive three reply options. Please try again.");
      setVariants(result.variants);
      setSelectedVariant(1);
      setReply(result.variants[0] ?? "");
      setNotice("Three reply options are ready. Check the wording before you post.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We couldn’t generate replies. Check your connection and try again.");
    } finally {
      setLoadingInstruction(null);
    }
  }

  function chooseVariant(variant: number) {
    const updatedVariants = variants.map((body, index) => index === selectedVariant - 1 ? reply : body);
    setVariants(updatedVariants);
    setSelectedVariant(variant);
    setReply(updatedVariants[variant - 1] ?? "");
    setErrorMessage("");
    setNotice("");
  }

  async function saveDraft() {
    setErrorMessage("");
    setNotice("");
    setSaving(true);
    try {
      const response = await fetch(`/api/reviews/${review.id}/draft`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant: selectedVariant, body: reply }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t save this reply.");
      setNotice("Draft saved.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We couldn’t save this reply. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function copyReply() {
    setErrorMessage("");
    setNotice("");
    try {
      await navigator.clipboard.writeText(reply);
      setNotice("Reply copied. Check it once more before posting.");
    } catch {
      setErrorMessage("We couldn’t copy the reply. Select the text and copy it manually.");
    }
  }

  async function markAsPosted() {
    setErrorMessage("");
    setNotice("");
    setPosting(true);
    try {
      const response = await fetch(`/api/reviews/${review.id}/published`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant: selectedVariant, body: reply }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t update this review.");
      router.push("/inbox");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We couldn’t mark this reply as posted. Check your connection and try again.");
    } finally {
      setPosting(false);
    }
  }

  async function postToGoogle() {
    setErrorMessage("");
    setNotice("");
    setPosting(true);
    try {
      const response = await fetch("/api/google/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId: review.id, variant: selectedVariant, body: reply }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t post this reply to Google.");
      router.push("/inbox");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We couldn’t post this reply to Google. Check your connection and try again.");
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-foreground" href="/inbox"><ArrowLeft aria-hidden="true" className="size-4" />Back to inbox</Link>

      <article className="rounded-card border border-border bg-background p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <span aria-hidden="true" className="font-semibold tracking-wide text-primary-dark dark:text-amber-300">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
          <span className="sr-only">{review.rating} out of 5 stars</span>
          <span className="text-sm font-semibold">{review.author || "Anonymous reviewer"}</span>
          <span className="text-sm text-muted">{location.name}</span>
          {review.urgency === "high" && <span className="rounded-full bg-danger/10 px-3 py-1 text-xs font-semibold text-danger">Urgent</span>}
        </div>
        <p className="mt-5 whitespace-pre-wrap text-base leading-7">{review.text}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
          <time dateTime={review.review_date}>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(review.review_date))}</time>
          <span>{review.language === "und" ? "Language not detected" : new Intl.DisplayNames(["en"], { type: "language" }).of(review.language) ?? review.language}</span>
          {location.googleReviewUrl && <a className="inline-flex min-h-11 items-center gap-1 font-medium text-primary-dark hover:underline dark:text-amber-300" href={location.googleReviewUrl} rel="noreferrer" target="_blank">Open Google review page <ExternalLink aria-hidden="true" className="size-3.5" /></a>}
        </div>
      </article>

      <section aria-labelledby="reply-heading" className="rounded-card border border-border bg-background p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold" id="reply-heading">Your reply</h1>
            <p className="mt-2 text-sm text-muted">Drafts are private until you choose to use one.</p>
          </div>
          {variants.length === 0 && <Button disabled={loadingInstruction !== null} onClick={() => void generate("regenerate")} type="button">{loadingInstruction ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Sparkles aria-hidden="true" className="size-4" />}Generate replies</Button>}
        </div>

        {variants.length > 0 && (
          <>
            <div aria-label="Reply options" className="mt-6 flex flex-wrap gap-2" role="tablist">
              {variants.map((_, index) => {
                const variant = index + 1;
                return <button aria-selected={selectedVariant === variant} className={`min-h-11 rounded-control px-4 text-sm font-semibold ${selectedVariant === variant ? "bg-primary/15 text-foreground" : "text-muted hover:bg-surface hover:text-foreground"}`} key={variant} onClick={() => chooseVariant(variant)} role="tab" type="button">Option {variant}</button>;
              })}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {instructions.map(({ label, value }) => <Button disabled={loadingInstruction !== null} key={value} onClick={() => void generate(value)} type="button" variant="outline">{loadingInstruction === value && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}{label}</Button>)}
              <Button disabled={loadingInstruction !== null} onClick={() => void generate("regenerate")} type="button" variant="outline">{loadingInstruction === "regenerate" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Regenerate</Button>
            </div>
          </>
        )}

        <div className="mt-5 space-y-2">
          <label className="text-sm font-semibold" htmlFor="reply-text">Edit your reply</label>
          <Textarea id="reply-text" maxLength={1200} onChange={(event) => setReply(event.target.value)} placeholder="Generate a reply, or write your own." value={reply} />
          <div className="flex flex-wrap justify-between gap-2 text-xs text-muted"><span>{wordCount} words</span><span>Check the reply before you post it.</span></div>
        </div>

        {errorMessage && <p className="mt-4 rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">{errorMessage}</p>}
        {notice && <p className="mt-4 rounded-control border border-success/30 bg-success/5 p-3 text-sm text-success" role="status">{notice}</p>}

        <div className="mt-5 flex flex-wrap gap-3">
          <Button disabled={saving || posting || !reply.trim()} onClick={() => void saveDraft()} type="button" variant="outline">{saving && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Save draft</Button>
          <Button disabled={!reply.trim() || posting} onClick={() => void copyReply()} type="button" variant="outline"><Copy aria-hidden="true" className="size-4" />Copy</Button>
          {googleEnabled && review.source === "google" && <Button disabled={posting || saving || !reply.trim()} onClick={() => void postToGoogle()} type="button">{posting ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <ExternalLink aria-hidden="true" className="size-4" />}Post to Google</Button>}
          <Button disabled={posting || saving || !reply.trim()} onClick={() => void markAsPosted()} type="button">{posting ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Check aria-hidden="true" className="size-4" />}Mark as posted</Button>
        </div>
      </section>
    </div>
  );
}
