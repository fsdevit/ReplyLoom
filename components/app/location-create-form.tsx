"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";
import { locationCreateSchema } from "@/lib/locations/schema";

export function LocationCreateForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const parsed = locationCreateSchema.safeParse({ name, address, googleReviewUrl });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the location details.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t add this location.");
      setName("");
      setAddress("");
      setGoogleReviewUrl("");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We couldn’t add this location. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="mt-8 rounded-card border border-border bg-background p-5 sm:p-6" onSubmit={submit}>
      <h2 className="font-display text-xl font-semibold">Add a location</h2>
      <p className="mt-1 text-sm text-muted">Each location has its own reviews and Google review link.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="new-location-name">Location name</Label><Input autoComplete="organization" id="new-location-name" maxLength={120} onChange={(event) => setName(event.target.value)} required value={name} /></div>
        <div className="space-y-2"><Label htmlFor="new-location-address">Address</Label><Input autoComplete="street-address" id="new-location-address" maxLength={300} onChange={(event) => setAddress(event.target.value)} value={address} /></div>
      </div>
      <div className="mt-4 space-y-2"><Label htmlFor="new-location-google-link">Google review link (optional)</Label><Input id="new-location-google-link" onChange={(event) => setGoogleReviewUrl(event.target.value)} type="url" value={googleReviewUrl} /></div>
      {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
      <Button className="mt-4" disabled={loading} type="submit">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Add location</Button>
    </form>
  );
}
