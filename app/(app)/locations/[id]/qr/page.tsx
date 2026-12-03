import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isGoogleReviewUrl } from "@/lib/reviews/google-review-url";

export const metadata: Metadata = { title: "Review QR code", robots: { index: false, follow: false } };

export default async function LocationQrPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: location, error } = await supabase.from("locations").select("id, name, google_review_url").eq("id", id).maybeSingle();
  if (error || !location) notFound();
  if (!isGoogleReviewUrl(location.google_review_url)) {
    return (
      <div className="mx-auto max-w-xl rounded-card border border-border bg-background p-6 text-center shadow-soft">
        <h1 className="font-display text-2xl font-semibold">Add a Google review link first</h1>
        <p className="mt-2 text-sm text-muted">Save a valid Google review link for this location before creating a QR card.</p>
        <Link className="mt-5 inline-flex min-h-11 items-center rounded-control border border-border px-4 text-sm font-semibold" href={`/locations/${location.id}`}>Back to location</Link>
      </div>
    );
  }
  const qrDataUrl = await QRCode.toDataURL(location.google_review_url, { width: 360, margin: 2, errorCorrectionLevel: "H" });

  return (
    <div className="mx-auto max-w-3xl rounded-card border border-border bg-background p-5 shadow-soft sm:p-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Review QR code</h1>
      <p className="mt-2 text-muted">Customers can scan this code to open the saved Google review link for {location.name}.</p>
      <Image alt={`QR code for the Google review page for ${location.name}`} className="mx-auto mt-6 size-72 max-w-full" height={360} src={qrDataUrl} unoptimized width={360} />
      <p className="mt-4 text-center text-sm text-muted">Thanks for visiting. Scan to share a review.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href={`/api/locations/${location.id}/qr`}>Download A5 PDF</a>
        <Link className="inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold hover:bg-surface" href={`/locations/${location.id}`}>Back to location</Link>
      </div>
    </div>
  );
}
