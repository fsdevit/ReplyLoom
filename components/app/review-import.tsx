"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Papa from "papaparse";
import { LoaderCircle } from "lucide-react";
import { Button, Input, Label, Select, Textarea } from "@/components/ui";
import { normalizeImportedDate, parsePastedReviews, parseRatingValue, type ParsedReviewBlock } from "@/lib/reviews/import";

type Location = { id: string; name: string };
type ReviewInput = { author: string; rating: number | null; reviewDate: string; text: string };
type ImportMode = "single" | "paste" | "csv";
type ColumnMapping = { author: string; rating: string; text: string; date: string };
type ImportResult = { inserted: number; duplicates: number; urgent?: number; languageCounts?: Record<string, number> };

const maximumCsvBytes = 2 * 1024 * 1024;
const maximumReviews = 100;
const today = new Date().toISOString().slice(0, 10);
const emptyMapping: ColumnMapping = { author: "", rating: "", text: "", date: "" };

function guessColumn(headers: string[], kind: keyof ColumnMapping) {
  const patterns: Record<keyof ColumnMapping, RegExp> = {
    author: /author|name|reviewer|customer/i,
    rating: /rating|stars?|score/i,
    text: /review|comment|text|feedback|content/i,
    date: /review.?date|date|time/i,
  };
  return headers.find((header) => patterns[kind].test(header)) ?? "";
}

function cleanParsedBlock(block: ParsedReviewBlock): ReviewInput {
  return { ...block, reviewDate: normalizeImportedDate(block.reviewDate) };
}

export function ReviewImport({ locations, initialOpen = false, onImported }: {
  locations: Location[];
  initialOpen?: boolean;
  onImported: (result: ImportResult) => void;
}) {
  const [open, setOpen] = useState(initialOpen);
  const [mode, setMode] = useState<ImportMode>("single");
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState("5");
  const [reviewDate, setReviewDate] = useState(today);
  const [reviewText, setReviewText] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [pasteEntries, setPasteEntries] = useState<ReviewInput[]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [csvMapping, setCsvMapping] = useState<ColumnMapping>(emptyMapping);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const mappedCsvReviews = useMemo(() => csvRows.map((row) => ({
    author: csvMapping.author ? (row[csvMapping.author] ?? "").trim() : "",
    rating: csvMapping.rating ? parseRatingValue(row[csvMapping.rating] ?? "") : null,
    reviewDate: csvMapping.date ? normalizeImportedDate(row[csvMapping.date] ?? "") : "",
    text: csvMapping.text ? (row[csvMapping.text] ?? "").trim() : "",
  })), [csvMapping, csvRows]);

  async function sendImport(entries: ReviewInput[], source: "paste" | "csv") {
    setErrorMessage("");
    if (!locationId) {
      setErrorMessage("Choose a location before importing reviews.");
      return;
    }
    if (entries.length === 0 || entries.length > maximumReviews) {
      setErrorMessage(`Choose between 1 and ${maximumReviews} reviews to import.`);
      return;
    }
    if (entries.some((entry) => entry.rating === null || entry.rating < 1 || entry.rating > 5)) {
      setErrorMessage("Choose a star rating for each review before importing.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/reviews/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId,
          source,
          reviews: entries.map((entry) => ({
            author: entry.author.trim(),
            rating: entry.rating,
            text: entry.text.trim(),
            ...(entry.reviewDate ? { reviewDate: entry.reviewDate } : {}),
          })),
        }),
      });
      const result = await response.json() as { error?: string; inserted?: number; duplicates?: number; urgent?: number; languageCounts?: Record<string, number> };
      if (!response.ok) throw new Error(result.error || "We couldn’t import these reviews.");
      const imported = { inserted: result.inserted ?? 0, duplicates: result.duplicates ?? 0, urgent: result.urgent ?? 0, languageCounts: result.languageCounts };
      onImported(imported);
      setPasteEntries([]);
      setPasteText("");
      setCsvRows([]);
      setCsvHeaders([]);
      setCsvMapping(emptyMapping);
      setReviewText("");
      setAuthor("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We couldn’t import these reviews. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function submitSingle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendImport([{ author, rating: Number(rating), reviewDate, text: reviewText }], "paste");
  }

  function parsePaste() {
    setErrorMessage("");
    const parsed = parsePastedReviews(pasteText).map(cleanParsedBlock);
    if (parsed.length === 0) {
      setErrorMessage("Paste one or more review blocks. Separate each review with a blank line.");
      return;
    }
    if (parsed.length > maximumReviews) {
      setErrorMessage(`You can paste up to ${maximumReviews} reviews at a time.`);
      return;
    }
    setPasteEntries(parsed);
  }

  async function readCsv(event: ChangeEvent<HTMLInputElement>) {
    setErrorMessage("");
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setErrorMessage("Choose a CSV file.");
      event.target.value = "";
      return;
    }
    if (file.size > maximumCsvBytes) {
      setErrorMessage("This CSV is larger than 2 MB. Split it into smaller files and try again.");
      event.target.value = "";
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (parsed) => {
        const headers = parsed.meta.fields ?? [];
        if (parsed.errors.length || headers.length === 0) {
          setErrorMessage("We couldn’t read this CSV. Check that it has a header row and valid comma-separated data.");
          return;
        }
        if (parsed.data.length > maximumReviews) {
          setErrorMessage(`This file has more than ${maximumReviews} reviews. Split it into smaller files and try again.`);
          return;
        }
        setCsvHeaders(headers);
        setCsvRows(parsed.data);
        setCsvMapping({
          author: guessColumn(headers, "author"),
          rating: guessColumn(headers, "rating"),
          text: guessColumn(headers, "text"),
          date: guessColumn(headers, "date"),
        });
      },
      error: () => setErrorMessage("We couldn’t read this CSV file. Check the file and try again."),
    });
    event.target.value = "";
  }

  function updatePasteEntry(index: number, patch: Partial<ReviewInput>) {
    setPasteEntries((entries) => entries.map((entry, entryIndex) => entryIndex === index ? { ...entry, ...patch } : entry));
  }

  const tabClass = (selected: boolean) => `min-h-11 rounded-control px-3 text-sm font-medium ${selected ? "bg-background text-foreground shadow-sm" : "text-muted hover:text-foreground"}`;

  return (
    <section className="rounded-card border border-border bg-background shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2 className="font-display text-xl font-semibold">Add reviews</h2>
          <p className="mt-1 text-sm text-muted">Add one review, paste a batch, or map a CSV file.</p>
        </div>
        <Button onClick={() => setOpen(!open)} type="button" variant="outline">{open ? "Close import" : "Import reviews"}</Button>
      </div>
      {open && (
        <div className="border-t border-border p-4 sm:p-5">
          {errorMessage && <p role="alert" className="mb-4 rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{errorMessage}</p>}
          {locations.length === 0 ? (
            <p className="text-sm leading-6 text-muted">Set up a location before you add reviews.</p>
          ) : (
            <>
              <div className="mb-5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div className="space-y-2"><Label htmlFor="import-location">Location</Label><Select id="import-location" onChange={(event) => setLocationId(event.target.value)} value={locationId}>{locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</Select></div>
                <div aria-label="Review import method" className="flex flex-wrap rounded-control bg-surface p-1">
                  {(["single", "paste", "csv"] as const).map((value) => <button aria-pressed={mode === value} className={tabClass(mode === value)} key={value} onClick={() => { setMode(value); setErrorMessage(""); }} type="button">{value === "single" ? "One review" : value === "paste" ? "Paste reviews" : "CSV upload"}</button>)}
                </div>
              </div>

              {mode === "single" && (
                <form className="grid gap-4 sm:grid-cols-2" onSubmit={submitSingle}>
                  <div className="space-y-2"><Label htmlFor="review-author">Reviewer name (optional)</Label><Input autoComplete="off" id="review-author" maxLength={200} onChange={(event) => setAuthor(event.target.value)} value={author} /></div>
                  <div className="space-y-2"><Label htmlFor="review-rating">Star rating</Label><Select id="review-rating" onChange={(event) => setRating(event.target.value)} value={rating}><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></Select></div>
                  <div className="space-y-2 sm:col-span-2"><Label htmlFor="review-date">Review date</Label><Input id="review-date" onChange={(event) => setReviewDate(event.target.value)} required type="date" value={reviewDate} /></div>
                  <div className="space-y-2 sm:col-span-2"><Label htmlFor="review-text">Review text (optional)</Label><Textarea id="review-text" maxLength={5000} onChange={(event) => setReviewText(event.target.value)} value={reviewText} /><p className="text-xs text-muted">A star rating without written feedback is okay.</p></div>
                  <div className="sm:col-span-2"><Button disabled={loading} type="submit">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Add review</Button></div>
                </form>
              )}

              {mode === "paste" && (
                <div className="space-y-4">
                  <div className="space-y-2"><Label htmlFor="paste-reviews">Review blocks</Label><Textarea id="paste-reviews" className="min-h-40" onChange={(event) => setPasteText(event.target.value)} placeholder={"Author: Jamie\nRating: 5 stars\nDate: 2026-04-15\nText: The team made dinner feel special.\n\nAuthor: Morgan\nRating: 3/5\nText: Good meal, but we waited a long time."} value={pasteText} /><p className="text-xs leading-5 text-muted">Separate reviews with a blank line. Use labels like Author:, Rating:, Date:, and Text: when you have them.</p></div>
                  <Button disabled={loading || !pasteText.trim()} onClick={parsePaste} type="button" variant="outline">Review pasted entries</Button>
                  {pasteEntries.length > 0 && (
                    <div className="space-y-4">
                      <p className="text-sm font-medium">{pasteEntries.length} review{pasteEntries.length === 1 ? "" : "s"} ready to import</p>
                      {pasteEntries.map((entry, index) => (
                        <article className="rounded-control border border-border p-3 sm:p-4" key={`${index}-${entry.text.slice(0, 16)}`}>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <div className="space-y-2"><Label htmlFor={`paste-author-${index}`}>Reviewer name</Label><Input id={`paste-author-${index}`} maxLength={200} onChange={(event) => updatePasteEntry(index, { author: event.target.value })} value={entry.author} /></div>
                            <div className="space-y-2"><Label htmlFor={`paste-rating-${index}`}>Star rating</Label><Select id={`paste-rating-${index}`} onChange={(event) => updatePasteEntry(index, { rating: event.target.value ? Number(event.target.value) : null })} value={entry.rating?.toString() ?? ""}><option value="">Choose rating</option><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></Select></div>
                            <div className="space-y-2"><Label htmlFor={`paste-date-${index}`}>Review date</Label><Input id={`paste-date-${index}`} onChange={(event) => updatePasteEntry(index, { reviewDate: event.target.value })} type="date" value={entry.reviewDate} /></div>
                            <div className="space-y-2 sm:col-span-3"><Label htmlFor={`paste-text-${index}`}>Review text</Label><Textarea id={`paste-text-${index}`} maxLength={5000} onChange={(event) => updatePasteEntry(index, { text: event.target.value })} value={entry.text} /></div>
                          </div>
                        </article>
                      ))}
                      <Button disabled={loading} onClick={() => void sendImport(pasteEntries, "paste")} type="button">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Import {pasteEntries.length} review{pasteEntries.length === 1 ? "" : "s"}</Button>
                    </div>
                  )}
                </div>
              )}

              {mode === "csv" && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="review-csv">CSV file (up to 2 MB)</Label>
                    <Input accept=".csv,text/csv" id="review-csv" onChange={readCsv} type="file" />
                    <p className="text-xs leading-5 text-muted">Use a header row. A star rating is required; reviewer name, written text, and date are optional.</p>
                  </div>
                  {csvHeaders.length > 0 && (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {(["author", "rating", "text", "date"] as const).map((field) => (
                          <div className="space-y-2" key={field}>
                            <Label htmlFor={`csv-${field}`}>{field === "author" ? "Reviewer name" : field === "rating" ? "Star rating (required)" : field === "text" ? "Review text (optional)" : "Review date"}</Label>
                            <Select id={`csv-${field}`} onChange={(event) => setCsvMapping((current) => ({ ...current, [field]: event.target.value }))} value={csvMapping[field]}>
                              <option value="">Not mapped</option>{csvHeaders.map((header) => <option key={header} value={header}>{header}</option>)}
                            </Select>
                          </div>
                        ))}
                      </div>
                      <div className="overflow-x-auto rounded-control border border-border">
                        <table className="w-full min-w-[560px] text-left text-sm">
                          <thead className="bg-surface text-muted"><tr><th className="p-3">Reviewer</th><th className="p-3">Rating</th><th className="p-3">Date</th><th className="p-3">Review preview</th></tr></thead>
                          <tbody>{mappedCsvReviews.slice(0, 5).map((entry, index) => <tr className="border-t border-border" key={index}><td className="max-w-32 truncate p-3">{entry.author || "—"}</td><td className="p-3">{entry.rating ?? "Choose a rating"}</td><td className="p-3">{entry.reviewDate || "Today"}</td><td className="max-w-64 truncate p-3">{entry.text || "No written text"}</td></tr>)}</tbody>
                        </table>
                      </div>
                      <p className="text-sm text-muted">Showing the first {Math.min(5, mappedCsvReviews.length)} of {mappedCsvReviews.length} rows.</p>
                      <Button disabled={loading || !csvMapping.rating} onClick={() => void sendImport(mappedCsvReviews, "csv")} type="button">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Import {mappedCsvReviews.length} reviews</Button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
