"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui";

export function ManageBillingButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function openPortal() {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/stripe/portal", { method: "POST" });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "We couldn’t open billing settings.");
      window.location.assign(result.url);
    } catch (portalError) {
      setError(portalError instanceof Error ? portalError.message : "We couldn’t open billing settings. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button disabled={loading} onClick={() => void openPortal()} type="button">
        {loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
        Manage billing
      </Button>
      {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}
