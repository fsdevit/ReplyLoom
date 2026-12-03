"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { Button, Input, Select } from "@/components/ui";
import { ReviewImport } from "@/components/app/review-import";
import { UrgentAlertPreference } from "@/components/app/urgent-alert-preference";

export type InboxReview = {
  id: string;
  location_id: string;
  author: string;
  rating: number;
  text: string;
  language: string;
  review_date: string;
  status: "needs_reply" | "replied" | "flagged";
  urgency: "none" | "high";
  urgency_reason: string | null;
  sentiment: number | null;
  topics: { review_id: string; topic: string; sentiment: number }[];
  hasChosenReply: boolean;
};

type Tab = InboxReview["status"];
type ReviewPage = { reviews: InboxReview[]; total: number; hasMore: boolean; loaded: boolean; loading: boolean };
type Counts = Record<Tab, number>;

const tabLabels: Record<Tab, string> = {
  needs_reply: "Needs reply",
  replied: "Replied",
  flagged: "Flagged",
};

function reviewDate(value: string) {
  const day = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(day)) return "Date unavailable";
  const date = new Date(`${day}T12:00:00`);
  return Number.isNaN(date.valueOf()) ? "Date unavailable" : format(date, "MMM d, yyyy");
}

function statusLabel(status: InboxReview["status"]) {
  if (status === "needs_reply") return "Needs reply";
  if (status === "replied") return "Replied";
  return "Flagged";
}

function sentimentLabel(sentiment: number | null) {
  if (sentiment === null) return "Not analyzed";
  if (sentiment < -0.15) return "Negative";
  if (sentiment > 0.15) return "Positive";
  return "Neutral";
}

export function ReviewInbox({
  canImport,
  initialImportOpen,
  importLocations,
  initialReviews,
  initialHasMore,
  counts,
  urgentAlertsEnabled,
}: {
  canImport: boolean;
  initialImportOpen: boolean;
  importLocations: { id: string; name: string }[];
  initialReviews: InboxReview[];
  initialHasMore: boolean;
  counts: Counts;
  urgentAlertsEnabled: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("needs_reply");
  const [pages, setPages] = useState<Record<Tab, ReviewPage>>({
    needs_reply: { reviews: initialReviews, total: counts.needs_reply, hasMore: initialHasMore, loaded: true, loading: false },
    replied: { reviews: [], total: counts.replied, hasMore: counts.replied > 0, loaded: false, loading: false },
    flagged: { reviews: [], total: counts.flagged, hasMore: counts.flagged > 0, loaded: false, loading: false },
  });
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("all");
  const [language, setLanguage] = useState("all");
  const [importNotice, setImportNotice] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [focusedReviewId, setFocusedReviewId] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [pageError, setPageError] = useState("");
  const [bulkState, setBulkState] = useState("");

  const currentPage = pages[activeTab];
  const fetchPage = useCallback(async (tab: Tab, offset: number) => {
    setPageError("");
    setPages((current) => ({ ...current, [tab]: { ...current[tab], loading: true } }));
    try {
      const response = await fetch(`/api/reviews?status=${tab}&offset=${offset}`);
      const result = await response.json() as { error?: string; reviews?: InboxReview[]; total?: number; hasMore?: boolean };
      if (!response.ok) throw new Error(result.error || "We couldn’t load more reviews.");
      const added = result.reviews ?? [];
      setPages((current) => ({
        ...current,
        [tab]: {
          reviews: offset === 0 ? added : [...current[tab].reviews, ...added],
          total: result.total ?? current[tab].total,
          hasMore: result.hasMore ?? false,
          loaded: true,
          loading: false,
        },
      }));
    } catch (error) {
      setPages((current) => ({ ...current, [tab]: { ...current[tab], loading: false } }));
      setPageError(error instanceof Error ? error.message : "We couldn’t load reviews. Check your connection and try again.");
    }
  }, []);

  function switchTab(tab: Tab) {
    setActiveTab(tab);
    setSelectedIds([]);
    setFocusedReviewId("");
    if (!pages[tab].loaded) void fetchPage(tab, 0);
  }

  const languageOptions = useMemo(() => [...new Set(Object.values(pages).flatMap((page) => page.reviews.map((review) => review.language)))].sort(), [pages]);
  const filteredReviews = useMemo(() => currentPage.reviews.filter((review) => {
    if (rating !== "all" && review.rating !== Number(rating)) return false;
    if (language !== "all" && review.language !== language) return false;
    const query = search.trim().toLocaleLowerCase();
    return !query || review.author.toLocaleLowerCase().includes(query) || review.text.toLocaleLowerCase().includes(query);
  }), [currentPage.reviews, language, rating, search]);
  const eligibleOnPage = filteredReviews.filter((review) => review.rating >= 4 && review.hasChosenReply && review.status !== "replied");
  const allEligibleSelected = eligibleOnPage.length > 0 && eligibleOnPage.every((review) => selectedIds.includes(review.id));

  const approveSelected = useCallback(async (ids: string[]) => {
    if (!ids.length) return;
    setBulkState("approving");
    setPageError("");
    try {
      const response = await fetch("/api/reviews/bulk-approved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewIds: ids }),
      });
      const result = await response.json() as { error?: string; approved?: number; skipped?: number; approvedIds?: string[] };
      if (!response.ok) throw new Error(result.error || "We couldn’t approve these replies.");
      setSelectedIds([]);
      const approvedCount = result.approved ?? 0;
      setImportNotice(`${approvedCount} ${approvedCount === 1 ? "reply" : "replies"} marked as posted. ${result.skipped ?? 0} skipped because no eligible saved reply was selected.`);
      await Promise.all((["needs_reply", "replied", "flagged"] as const).map((tab) => fetchPage(tab, 0)));
      router.refresh();
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "We couldn’t approve these replies. Check your connection and try again.");
    } finally {
      setBulkState("");
    }
  }, [fetchPage, router]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (event.key === "Escape" && helpOpen) {
        setHelpOpen(false);
        return;
      }
      if (event.key === "?") {
        event.preventDefault();
        setHelpOpen((open) => !open);
        return;
      }
      if (!filteredReviews.length) return;
      if (event.key.toLowerCase() === "j" || event.key.toLowerCase() === "k") {
        event.preventDefault();
        const currentIndex = filteredReviews.findIndex((review) => review.id === focusedReviewId);
        const direction = event.key.toLowerCase() === "j" ? 1 : -1;
        const nextIndex = currentIndex < 0 ? (direction > 0 ? 0 : filteredReviews.length - 1) : Math.max(0, Math.min(filteredReviews.length - 1, currentIndex + direction));
        const next = filteredReviews[nextIndex];
        setFocusedReviewId(next.id);
        document.getElementById(`review-link-${next.id}`)?.focus();
      } else if (event.key.toLowerCase() === "e" && focusedReviewId) {
        event.preventDefault();
        router.push(`/inbox/${focusedReviewId}`);
      } else if (event.key.toLowerCase() === "a" && focusedReviewId) {
        event.preventDefault();
        const review = filteredReviews.find((item) => item.id === focusedReviewId);
        if (review?.rating && review.rating >= 4 && review.hasChosenReply && review.status !== "replied") {
          void approveSelected([review.id]);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [approveSelected, filteredReviews, focusedReviewId, helpOpen, router]);

  function toggleSelected(reviewId: string, checked: boolean) {
    setSelectedIds((current) => checked ? [...new Set([...current, reviewId])] : current.filter((id) => id !== reviewId));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary-dark dark:text-amber-300">Review workspace</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Review inbox</h1>
          <p className="mt-2 text-muted">Check each review, then draft and approve a reply.</p>
        </div>
        <Button onClick={() => setHelpOpen(true)} type="button" variant="outline">Keyboard shortcuts <span aria-hidden="true" className="ml-1 rounded border border-border px-1.5 py-0.5 text-xs">?</span></Button>
      </header>

      {canImport && (
        <div id="review-import-panel" className="scroll-mt-24">
          <ReviewImport
            initialOpen={initialImportOpen}
            locations={importLocations}
            onImported={(result) => {
              const added = result.inserted;
              const duplicateCount = result.duplicates;
              const urgent = result.urgent ?? 0;
              setImportNotice(`${added} review${added === 1 ? "" : "s"} added. ${duplicateCount} duplicate${duplicateCount === 1 ? "" : "s"} skipped. ${urgent} urgent review${urgent === 1 ? "" : "s"} flagged.`);
              void Promise.all((["needs_reply", "flagged"] as const).map((tab) => fetchPage(tab, 0)));
              router.refresh();
            }}
          />
        </div>
      )}

      {importNotice && <p role="status" className="rounded-control border border-success/30 bg-success/5 p-3 text-sm text-success">{importNotice}</p>}
      {pageError && <p role="alert" className="rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{pageError}</p>}
      <UrgentAlertPreference initialEnabled={urgentAlertsEnabled} />

      <section aria-label="Review filters" className="rounded-card border border-border bg-background p-4 shadow-soft sm:p-5">
        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          {(Object.keys(tabLabels) as Tab[]).map((tab) => (
            <button aria-pressed={activeTab === tab} className={`min-h-11 rounded-control px-3 text-sm font-medium ${activeTab === tab ? "bg-primary/15 text-foreground" : "text-muted hover:bg-surface hover:text-foreground"}`} key={tab} onClick={() => switchTab(tab)} type="button">{tabLabels[tab]} <span className="ml-1 text-xs text-muted">{pages[tab].total}</span></button>
          ))}
        </div>
        {eligibleOnPage.length > 0 && <button className="mt-3 min-h-11 text-sm font-medium text-primary-dark underline-offset-2 hover:underline dark:text-amber-300" onClick={() => setSelectedIds(allEligibleSelected ? selectedIds.filter((id) => !eligibleOnPage.some((review) => review.id === id)) : [...new Set([...selectedIds, ...eligibleOnPage.map((review) => review.id)])])} type="button">{allEligibleSelected ? "Clear eligible selection" : `Select all ${eligibleOnPage.length} eligible reviews on this page`}</button>}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <label className="sr-only" htmlFor="review-search">Search reviews</label>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="pl-9" id="review-search" onChange={(event) => setSearch(event.target.value)} placeholder="Search reviews" type="search" value={search} />
          </div>
          <div><label className="sr-only" htmlFor="review-rating-filter">Filter by rating</label><Select id="review-rating-filter" onChange={(event) => setRating(event.target.value)} value={rating}><option value="all">All ratings</option><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></Select></div>
          <div><label className="sr-only" htmlFor="review-language-filter">Filter by language</label><Select id="review-language-filter" onChange={(event) => setLanguage(event.target.value)} value={language}><option value="all">All languages</option>{languageOptions.map((code) => <option key={code} value={code}>{code === "und" ? "Unknown language" : new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code}</option>)}</Select></div>
        </div>
      </section>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-primary/30 bg-primary/5 p-3">
          <p className="text-sm font-medium">{selectedIds.length} eligible review{selectedIds.length === 1 ? "" : "s"} selected</p>
          <Button disabled={bulkState !== ""} onClick={() => void approveSelected(selectedIds)} type="button">{bulkState === "approving" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Approve and mark posted</Button>
        </div>
      )}

      <section aria-label={`${tabLabels[activeTab]} reviews`} aria-live="polite" className="space-y-3">
        {currentPage.loading && !currentPage.reviews.length ? <div className="rounded-card border border-border bg-background p-6 text-center text-sm text-muted"><LoaderCircle aria-hidden="true" className="mx-auto size-5 animate-spin" />Loading reviews…</div> : null}
        {!currentPage.loading && !filteredReviews.length ? (
          <div className="rounded-card border border-dashed border-border bg-background px-6 py-12 text-center">
            <Sparkles aria-hidden="true" className="mx-auto size-8 text-primary-dark dark:text-amber-300" />
            <h2 className="mt-4 font-display text-xl font-semibold">{currentPage.total === 0 ? activeTab === "needs_reply" ? "Your inbox is empty" : `No reviews ${activeTab === "replied" ? "are replied" : "are flagged"}` : "No reviews match these filters"}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{currentPage.total === 0 ? activeTab === "needs_reply" ? "Add one review, paste a batch, or upload a CSV to start your reply queue." : "Reviews will appear here when their status changes." : "Try another search or filter, or load the next page."}</p>
            {!canImport && currentPage.total === 0 && activeTab === "needs_reply" && <Link className="mt-5 inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" href="/onboarding">Set up your first location</Link>}
          </div>
        ) : filteredReviews.map((review) => {
          const eligible = review.rating >= 4 && review.hasChosenReply && review.status !== "replied";
          return (
            <article className={`grid gap-3 rounded-card border bg-background p-4 shadow-soft sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:p-5 ${focusedReviewId === review.id ? "border-primary ring-2 ring-primary/40" : "border-border"}`} key={review.id}>
              <div className="flex items-center gap-3 sm:contents">
                <input aria-label={`Select ${review.author || "anonymous"} review`} checked={selectedIds.includes(review.id)} className="size-5 shrink-0 accent-amber-500 disabled:opacity-40" disabled={!eligible} onChange={(event) => toggleSelected(review.id, event.target.checked)} type="checkbox" />
                <Link className="min-w-0 flex-1 rounded-control outline-none focus-visible:ring-2 focus-visible:ring-primary sm:contents" href={`/inbox/${review.id}`} id={`review-link-${review.id}`} onFocus={() => setFocusedReviewId(review.id)}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span aria-hidden="true" className="font-semibold tracking-wide text-primary-dark dark:text-amber-300">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                      <span className="sr-only">{review.rating} out of 5 stars</span>
                      <span className="max-w-[14rem] truncate text-sm font-semibold">{review.author || "Anonymous reviewer"}</span>
                      {review.urgency === "high" && <span className="rounded-full bg-danger/10 px-2.5 py-1 text-xs font-semibold text-danger" title={review.urgency_reason ?? undefined}>Urgent</span>}
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{review.text}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${review.sentiment !== null && review.sentiment < -0.15 ? "bg-danger/10 text-danger" : "bg-surface text-muted"}`}>{sentimentLabel(review.sentiment)} sentiment</span>
                      {review.topics.slice(0, 3).map((topic) => <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary-dark dark:text-amber-300" key={topic.topic}>{topic.topic}</span>)}
                      {review.hasChosenReply && <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">Reply selected</span>}
                    </div>
                  </div>
                </Link>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs text-muted sm:flex-col sm:items-end">
                <time dateTime={review.review_date}>{reviewDate(review.review_date)}</time>
                <span className="rounded-full bg-surface px-3 py-1.5 font-medium">{statusLabel(review.status)}</span>
              </div>
            </article>
          );
        })}
      </section>

      {currentPage.hasMore && (
        <div className="flex justify-center">
          <Button disabled={currentPage.loading} onClick={() => void fetchPage(activeTab, currentPage.reviews.length)} type="button" variant="outline">{currentPage.loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Load more reviews</Button>
        </div>
      )}

      {helpOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setHelpOpen(false)}>
          <section aria-labelledby="shortcut-help-title" aria-modal="true" className="w-full max-w-md rounded-card border border-border bg-background p-6 shadow-soft" onClick={(event) => event.stopPropagation()} role="dialog">
            <div className="flex items-start justify-between gap-4">
              <div><h2 className="font-display text-xl font-semibold" id="shortcut-help-title">Keyboard shortcuts</h2><p className="mt-1 text-sm text-muted">Use these when the inbox is focused.</p></div>
              <button aria-label="Close keyboard shortcuts" className="min-h-11 min-w-11 rounded-control border border-border text-sm" onClick={() => setHelpOpen(false)} type="button">×</button>
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              <Shortcut keyName="J" description="Move to the next review" />
              <Shortcut keyName="K" description="Move to the previous review" />
              <Shortcut keyName="E" description="Edit the selected review" />
              <Shortcut keyName="A" description="Approve a selected eligible reply" />
              <Shortcut keyName="?" description="Show or hide this help" />
              <Shortcut keyName="Esc" description="Close this help" />
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}

function Shortcut({ keyName, description }: { keyName: string; description: string }) {
  return <div className="flex items-center justify-between gap-4"><dt className="text-muted">{description}</dt><dd><kbd className="rounded border border-border bg-surface px-2 py-1 font-mono">{keyName}</kbd></dd></div>;
}
