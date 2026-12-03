"use client";

import { useEffect, useState } from "react";

type Preferences = { necessary: true; analytics: boolean };
const STORAGE_KEY = "replymosaic-cookie-preferences";

function readPreferences(): Preferences | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "analytics" in parsed &&
      typeof parsed.analytics === "boolean"
    ) {
      return { necessary: true, analytics: parsed.analytics };
    }
  } catch {
    return null;
  }
  return null;
}

function AnalyticsLoader({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    const source = process.env.NEXT_PUBLIC_ANALYTICS_SCRIPT_URL;
    if (!source) return;
    try {
      const url = new URL(source);
      if (url.protocol !== "https:") return;
      const script = document.createElement("script");
      script.src = url.toString();
      script.async = true;
      script.dataset.replymosaicAnalytics = "true";
      document.head.appendChild(script);
      return () => script.remove();
    } catch {
      return;
    }
  }, [enabled]);
  return null;
}

export function CookieConsent() {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const saved = readPreferences();
    setPreferences(saved);
    setAnalytics(saved?.analytics ?? false);
  }, []);

  function save(enabled: boolean) {
    const next = { necessary: true as const, analytics: enabled };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setPreferences(next);
    setAnalytics(enabled);
  }

  return (
    <>
      <AnalyticsLoader enabled={analytics && !!preferences} />
      {preferences && (
        <button
          className="fixed bottom-3 right-3 z-40 min-h-11 rounded-control border border-border bg-background px-4 text-sm font-semibold text-foreground shadow-soft hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:bottom-6 sm:right-6"
          onClick={() => {
            setAnalytics(preferences.analytics);
            setCustomizing(true);
            setPreferences(null);
          }}
          type="button"
        >
          Cookie settings
        </button>
      )}
      {!preferences && (
        <aside aria-label="Cookie preferences" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-3xl rounded-card border border-border bg-background p-5 shadow-2xl sm:inset-x-6 sm:bottom-6 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xl">
              <h2 className="font-semibold">Your privacy choices</h2>
              <p className="mt-1 text-sm leading-6 text-muted">We use essential storage to remember your choices. Optional analytics help us understand site use and stay off until you allow them.</p>
              {customizing && (
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center gap-3">
                    <input checked className="size-5 accent-primary" disabled id="cookie-essential" type="checkbox" />
                    <label className="text-sm font-medium" htmlFor="cookie-essential">Essential storage (always on)</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input checked={analytics} className="size-5 accent-primary" id="cookie-analytics" onChange={(event) => setAnalytics(event.target.checked)} type="checkbox" />
                    <label className="text-sm font-medium" htmlFor="cookie-analytics">Optional analytics</label>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <button className="min-h-11 rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" onClick={() => save(false)} type="button">Reject optional</button>
              <button className="min-h-11 rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" onClick={() => setCustomizing((value) => !value)} type="button">{customizing ? "Close preferences" : "Customize"}</button>
              {customizing ? (
                <button className="min-h-11 rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" onClick={() => save(analytics)} type="button">Save choices</button>
              ) : (
                <button className="min-h-11 rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" onClick={() => save(true)} type="button">Accept all</button>
              )}
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
