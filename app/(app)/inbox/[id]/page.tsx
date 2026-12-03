import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReplyEditor, type ReplyDraft } from "@/components/app/reply-editor";
import { isGoogleBusinessEnabled } from "@/lib/google/flag";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Review reply", robots: { index: false, follow: false } };

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: review, error: reviewError } = await supabase
    .from("reviews")
    .select("id, location_id, author, rating, text, language, review_date, status, urgency, source")
    .eq("id", id)
    .maybeSingle();
  if (reviewError || !review) notFound();

  const [{ data: location, error: locationError }, { data: drafts, error: draftsError }] = await Promise.all([
    supabase.from("locations").select("id, name, business_id, google_review_url").eq("id", review.location_id).maybeSingle(),
    supabase.from("reply_drafts").select("id, variant, body, chosen, created_at").eq("review_id", review.id).order("variant"),
  ]);
  if (locationError || draftsError || !location) notFound();

  return (
    <ReplyEditor
      drafts={(drafts ?? []) as ReplyDraft[]}
      location={{ name: location.name, googleReviewUrl: location.google_review_url }}
      review={review}
      googleEnabled={isGoogleBusinessEnabled()}
    />
  );
}
