import type { SupabaseClient } from "@supabase/supabase-js";
import { buildReviewInsights, type InsightDraft, type InsightReview, type InsightTopic, type ReviewInsights } from "@/lib/reviews/insights";

export type InsightsQuery = {
  locationId?: string;
  startDate: string;
  endDate: string;
};

export type LoadedInsights = {
  locationOptions: { id: string; name: string }[];
  insights: ReviewInsights;
};

export async function loadInsights(supabase: SupabaseClient, query: InsightsQuery): Promise<LoadedInsights> {
  const { data: locations, error: locationsError } = await supabase
    .from("locations")
    .select("id, name")
    .order("created_at");
  if (locationsError) throw locationsError;
  const locationOptions = locations ?? [];
  const locationIds = query.locationId
    ? locationOptions.filter((location) => location.id === query.locationId).map((location) => location.id)
    : locationOptions.map((location) => location.id);
  if (query.locationId && locationIds.length === 0) throw new Error("That location is not in your workspace.");

  const reviews: InsightReview[] = [];
  for (let offset = 0; locationIds.length && offset < 100_000; offset += 500) {
    const { data, error } = await supabase
      .from("reviews")
      .select("id, location_id, rating, language, status, review_date, created_at")
      .in("location_id", locationIds)
      .gte("review_date", `${query.startDate}T00:00:00.000Z`)
      .lte("review_date", `${query.endDate}T23:59:59.999Z`)
      .order("review_date", { ascending: true })
      .range(offset, offset + 499);
    if (error) throw error;
    reviews.push(...(data ?? []) as InsightReview[]);
    if (!data || data.length < 500) break;
  }

  const topics: InsightTopic[] = [];
  const drafts: InsightDraft[] = [];
  for (let offset = 0; offset < reviews.length; offset += 200) {
    const ids = reviews.slice(offset, offset + 200).map((review) => review.id);
    const [{ data: topicRows, error: topicsError }, { data: draftRows, error: draftsError }] = await Promise.all([
      supabase.from("review_topics").select("review_id, topic, sentiment").in("review_id", ids),
      supabase.from("reply_drafts").select("review_id, marked_published_at").eq("chosen", true).not("marked_published_at", "is", null).in("review_id", ids),
    ]);
    if (topicsError) throw topicsError;
    if (draftsError) throw draftsError;
    topics.push(...(topicRows ?? []) as InsightTopic[]);
    drafts.push(...(draftRows ?? []) as InsightDraft[]);
  }

  return {
    locationOptions,
    insights: buildReviewInsights(reviews, topics, drafts, query.startDate, query.endDate),
  };
}
