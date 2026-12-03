import type { SupabaseClient } from "@supabase/supabase-js";

export async function saveChosenReply(
  supabase: SupabaseClient,
  reviewId: string,
  variant: number,
  body: string,
  markedPublishedAt: string | null = null,
) {
  const { error: clearError } = await supabase
    .from("reply_drafts")
    .update({ chosen: false })
    .eq("review_id", reviewId);
  if (clearError) throw clearError;

  const { error } = await supabase
    .from("reply_drafts")
    .upsert({
      review_id: reviewId,
      variant,
      body,
      chosen: true,
      marked_published_at: markedPublishedAt,
    }, { onConflict: "review_id,variant" });
  if (error) throw error;
}
