import type { SupabaseClient } from "@supabase/supabase-js";

export type InboxStatus = "needs_reply" | "replied" | "flagged";
export const inboxPageSize = 50;

export async function loadInboxPage(supabase: SupabaseClient, status: InboxStatus, offset: number) {
  const { data: reviews, count, error } = await supabase
    .from("reviews")
    .select("id, location_id, author, rating, text, language, review_date, status, urgency, urgency_reason, sentiment", { count: "exact" })
    .eq("status", status)
    .order("urgency", { ascending: true })
    .order("review_date", { ascending: false })
    .range(offset, offset + inboxPageSize - 1);
  if (error) throw error;

  const ids = (reviews ?? []).map((review) => review.id);
  let topics: { review_id: string; topic: string; sentiment: number }[] = [];
  let chosenReviewIds: string[] = [];
  if (ids.length) {
    const [{ data: topicRows, error: topicsError }, { data: draftRows, error: draftsError }] = await Promise.all([
      supabase.from("review_topics").select("review_id, topic, sentiment").in("review_id", ids),
      supabase.from("reply_drafts").select("review_id").eq("chosen", true).in("review_id", ids),
    ]);
    if (topicsError) throw topicsError;
    if (draftsError) throw draftsError;
    topics = topicRows ?? [];
    chosenReviewIds = [...new Set((draftRows ?? []).map((draft) => draft.review_id))];
  }

  const topicsByReview = new Map<string, typeof topics>();
  for (const topic of topics) {
    const current = topicsByReview.get(topic.review_id) ?? [];
    current.push(topic);
    topicsByReview.set(topic.review_id, current);
  }
  const chosenSet = new Set(chosenReviewIds);
  return {
    reviews: (reviews ?? []).map((review) => ({
      ...review,
      topics: topicsByReview.get(review.id) ?? [],
      hasChosenReply: chosenSet.has(review.id),
    })),
    total: count ?? 0,
    hasMore: offset + (reviews?.length ?? 0) < (count ?? 0),
  };
}
