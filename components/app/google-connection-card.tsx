"use client";

import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button, Select } from "@/components/ui";

type GoogleLocation = { accountId: string; accountName: string; locationId: string; title: string };
type GoogleReviewPreview = { id: string; author: string; rating: number; text: string; date: string | null };

export function GoogleConnectionCard({
  enabled,
  isOwner,
  businessId,
  locationId,
  status,
  interested = false,
  connectionResult,
}: {
  enabled: boolean;
  isOwner: boolean;
  businessId: string;
  locationId: string;
  status: string;
  interested?: boolean;
  connectionResult?: string;
}) {
  const [locations, setLocations] = useState<GoogleLocation[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [subscribed, setSubscribed] = useState(interested);
  const [remoteReviews, setRemoteReviews] = useState<GoogleReviewPreview[]>([]);
  useEffect(() => {
    if (connectionResult === "connected") setNotice("Google account connected. Choose the matching Google location below.");
    if (connectionResult === "error") setError("Google could not connect. Check the account and OAuth setup, then try again.");
  }, [connectionResult]);

  useEffect(() => {
    if (!enabled || !isOwner) return;
    let active = true;
    void fetch(`/api/google/accounts?locationId=${encodeURIComponent(locationId)}`)
      .then(async (response) => {
        const result = await response.json() as { locations?: GoogleLocation[]; selected?: { accountId: string | null; locationId: string | null }; error?: string };
        if (!response.ok) throw new Error(result.error || "We couldn’t load Google locations.");
        if (!active) return;
        const choices = result.locations ?? [];
        setLocations(choices);
        const current = choices.find((item) => item.accountId === result.selected?.accountId && item.locationId === result.selected?.locationId);
        setSelected(current ? `${current.accountId}|${current.locationId}` : "");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message = cause instanceof Error ? cause.message : "We couldn’t load Google locations.";
        if (!message.includes("Connect Google")) setError(message);
      });
    return () => { active = false; };
  }, [enabled, isOwner, locationId, status]);

  async function saveInterest() {
    setError("");
    setNotice("");
    setLoading("interest");
    try {
      const response = await fetch("/api/google-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !subscribed }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t save your preference.");
      setSubscribed(!subscribed);
      setNotice(!subscribed ? "We’ll email you when the Google connection is ready." : "Google update emails are turned off.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t save your preference. Try again.");
    } finally {
      setLoading("");
    }
  }

  async function linkLocation() {
    const [accountId, googleLocationId] = selected.split("|");
    if (!accountId || !googleLocationId) {
      setError("Choose a Google location first.");
      return;
    }
    setError("");
    setNotice("");
    setLoading("link");
    try {
      const response = await fetch("/api/google/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locationId, accountId, googleLocationId }),
      });
      const result = await response.json() as { error?: string; locationName?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t link the Google location.");
      setNotice(`${result.locationName ?? "Google location"} is connected.`);
      window.location.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t link the Google location. Try again.");
    } finally {
      setLoading("");
    }
  }

  async function loadGoogleReviews() {
    setError("");
    setNotice("");
    setLoading("preview");
    try {
      const response = await fetch(`/api/google/reviews?locationId=${encodeURIComponent(locationId)}`);
      const result = await response.json() as { error?: string; reviews?: GoogleReviewPreview[] };
      if (!response.ok) throw new Error(result.error || "We couldn’t load Google reviews.");
      setRemoteReviews(result.reviews ?? []);
      setNotice(`${result.reviews?.length ?? 0} Google review${result.reviews?.length === 1 ? "" : "s"} found.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t load Google reviews. Try again.");
    } finally {
      setLoading("");
    }
  }

  async function importGoogleReviews() {
    setError("");
    setNotice("");
    setLoading("import");
    try {
      const response = await fetch("/api/google/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locationId }),
      });
      const result = await response.json() as { error?: string; inserted?: number; duplicates?: number; urgent?: number; message?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t import Google reviews.");
      setNotice(result.message ?? `${result.inserted ?? 0} Google reviews added. ${result.duplicates ?? 0} duplicates skipped. ${result.urgent ?? 0} urgent reviews flagged.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t import Google reviews. Try again.");
    } finally {
      setLoading("");
    }
  }

  return (
    <section className="rounded-card border border-border bg-background p-5 shadow-soft">
      <h2 className="font-display text-xl font-semibold">Google Business Profile</h2>
      {!enabled ? (
        <>
          <p className="mt-2 text-sm leading-6 text-muted">Connect Google (waiting for approval). You can add reviews by paste or CSV while access is pending.</p>
          <Button className="mt-4" disabled={loading !== ""} onClick={() => void saveInterest()} type="button" variant="outline">{loading === "interest" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}{subscribed ? "Turn off Google update emails" : "Email me when it’s ready"}</Button>
        </>
      ) : !isOwner ? (
        <p className="mt-2 text-sm leading-6 text-muted">Ask the business owner to connect and link a Google location.</p>
      ) : (
        <>
          <p className="mt-2 text-sm leading-6 text-muted">Use the official Google Business Profile API to import reviews and post replies you have approved.</p>
          <a className="mt-4 inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href={`/api/google/connect?businessId=${encodeURIComponent(businessId)}&locationId=${encodeURIComponent(locationId)}`}>Connect Google account</a>
          {locations.length > 0 && (
            <div className="mt-5 space-y-3">
              <label className="block space-y-2 text-sm font-medium" htmlFor="google-location-select">Google location
                <Select id="google-location-select" onChange={(event) => setSelected(event.target.value)} value={selected}>
                  <option value="">Choose a Google location</option>
                  {locations.map((item) => <option key={`${item.accountId}|${item.locationId}`} value={`${item.accountId}|${item.locationId}`}>{item.title} — {item.accountName}</option>)}
                </Select>
              </label>
              <Button disabled={loading !== "" || !selected} onClick={() => void linkLocation()} type="button" variant="outline">{loading === "link" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Link Google location</Button>
            </div>
          )}
          {status === "connected" && (
            <div className="mt-5 space-y-3">
              <Button disabled={loading !== ""} onClick={() => void loadGoogleReviews()} type="button" variant="outline">{loading === "preview" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Preview Google reviews</Button>
              {remoteReviews.length > 0 && (
                <div className="rounded-control border border-border p-3">
                  <ul className="max-h-64 space-y-3 overflow-y-auto text-sm">
                    {remoteReviews.slice(0, 10).map((review) => <li className="border-b border-border pb-3 last:border-0 last:pb-0" key={review.id}><p className="font-medium">{review.rating} stars · {review.author}</p><p className="mt-1 line-clamp-2 text-muted">{review.text}</p></li>)}
                  </ul>
                  {remoteReviews.length > 10 && <p className="mt-3 text-xs text-muted">Showing the first 10 of {remoteReviews.length} Google reviews.</p>}
                  <Button className="mt-3" disabled={loading !== ""} onClick={() => void importGoogleReviews()} type="button">{loading === "import" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Import Google reviews</Button>
                </div>
              )}
            </div>
          )}
        </>
      )}
      {status === "connected" && enabled && <p className="mt-3 text-xs font-medium text-success">Google reviews are connected for this location.</p>}
      {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
      {notice && <p className="mt-3 text-sm text-success" role="status">{notice}</p>}
    </section>
  );
}
