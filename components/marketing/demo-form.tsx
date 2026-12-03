"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Star } from "lucide-react";
import { Button, Label, Select, Textarea } from "@/components/ui";

const businessTypes = ["restaurant", "dental clinic", "salon", "hotel", "gym", "local shop"] as const;

export function DemoForm() {
  const [review, setReview] = useState("");
  const [rating, setRating] = useState(5);
  const [businessType, setBusinessType] = useState<(typeof businessTypes)[number]>("restaurant");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setReply("");
    setLoading(true);
    try {
      const response = await fetch("/api/demo/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review, rating, businessType }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
            ? result.error
            : "The demo could not create a reply. Please try again.";
        throw new Error(message);
      }
      if (
        typeof result !== "object" ||
        result === null ||
        !("reply" in result) ||
        typeof result.reply !== "string"
      ) {
        throw new Error("The demo returned an unexpected response. Please try again.");
      }
      setReply(result.reply);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "The demo could not create a reply. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-background p-5 shadow-soft sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Try the reply demo</p>
          <p className="mt-1 text-sm text-muted">One example reply. No account needed.</p>
        </div>
        <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary-dark dark:text-amber-300">DEMO</span>
      </div>
      <form className="space-y-5" onSubmit={submit}>
        <div>
          <Label className="mb-2 block text-sm font-medium" htmlFor="demo-review">Paste a review</Label>
          <Textarea
            id="demo-review"
            maxLength={1000}
            onChange={(event) => setReview(event.target.value)}
            placeholder="The food was lovely, and our server made us feel welcome."
            required
            value={review}
          />
          <p className="mt-1.5 text-right text-xs text-muted">{review.length}/1,000</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Star rating</legend>
            <div className="flex h-11 items-center gap-1">
              {Array.from({ length: 5 }, (_, index) => {
                const value = index + 1;
                return (
                  <button
                    aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                    aria-pressed={rating === value}
                    className="grid size-11 place-items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    key={value}
                    onClick={() => setRating(value)}
                    type="button"
                  >
                    <Star aria-hidden="true" className={`size-5 ${value <= rating ? "fill-amber-400 text-amber-500" : "text-slate-400"}`} />
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div>
            <Label className="mb-2 block text-sm font-medium" htmlFor="demo-business">Business type</Label>
            <Select id="demo-business" onChange={(event) => setBusinessType(event.target.value as (typeof businessTypes)[number])} value={businessType}>
              {businessTypes.map((type) => <option key={type} value={type}>{type.replace(/\b\w/g, (letter) => letter.toUpperCase())}</option>)}
            </Select>
          </div>
        </div>
        <Button className="w-full sm:w-auto" disabled={loading || review.trim().length < 8} type="submit">
          {loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
          {loading ? "Writing your example…" : "Create a sample reply"}
        </Button>
      </form>
      {error && <p aria-live="polite" className="mt-4 rounded-control border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
      {reply && (
        <div aria-live="polite" className="mt-5 rounded-xl border border-primary/40 bg-primary/5 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary-dark dark:text-amber-300">Demo reply · Review before use</p>
          <p className="mt-3 text-sm leading-7 text-foreground">{reply}</p>
          <p className="mt-3 text-xs leading-5 text-muted">This is an AI-generated example. It has not been posted or saved.</p>
        </div>
      )}
    </div>
  );
}
