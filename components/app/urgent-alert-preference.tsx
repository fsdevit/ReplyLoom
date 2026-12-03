"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

export function UrgentAlertPreference({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function update(value: boolean) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/notifications/urgent-alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: value }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t save this setting.");
      setEnabled(value);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t save this setting. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-background px-4 py-3">
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium" htmlFor="urgent-alerts-toggle">
        <input checked={enabled} className="size-4 accent-amber-500" disabled={loading} id="urgent-alerts-toggle" onChange={(event) => void update(event.target.checked)} type="checkbox" />
        Email me about new urgent reviews
      </label>
      {loading && <LoaderCircle aria-label="Saving alert preference" className="size-4 animate-spin text-muted" role="status" />}
      {error && <p className="w-full text-sm text-danger" role="alert">{error}</p>}
      {!loading && !error && <span className="sr-only" role="status">{enabled ? "Urgent email alerts are on." : "Urgent email alerts are off."}</span>}
    </div>
  );
}
