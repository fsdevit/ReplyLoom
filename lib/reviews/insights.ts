import { differenceInMinutes, format, parseISO } from "date-fns";

export type InsightReview = {
  id: string;
  location_id: string;
  rating: number;
  language: string;
  status: string;
  review_date: string;
  created_at: string;
};

export type InsightTopic = {
  review_id: string;
  topic: string;
  sentiment: number;
};

export type InsightDraft = {
  review_id: string;
  marked_published_at: string | null;
};

export type InsightLocation = { id: string; name: string };

export type ReviewInsights = {
  reviewCount: number;
  responseRate: number;
  averageRating: number | null;
  averageResponseHours: number | null;
  ratingTrend: { date: string; averageRating: number; reviewCount: number }[];
  praisedTopics: { topic: string; count: number }[];
  complaintTopics: { topic: string; count: number }[];
  languages: { language: string; count: number }[];
  whatToLookAt: string[];
};

const topicLabels: Record<string, string> = {
  "wait time": "Wait time",
  service: "Service",
  food: "Food",
  price: "Price",
  cleanliness: "Cleanliness",
  staff: "Staff",
  quality: "Quality",
  location: "Location",
  other: "Other",
};

export function buildReviewInsights(
  reviews: InsightReview[],
  topics: InsightTopic[],
  drafts: InsightDraft[],
  startDate: string,
  endDate: string,
): ReviewInsights {
  const reviewById = new Map(reviews.map((review) => [review.id, review]));
  const publishedByReview = new Map(
    drafts.filter((draft) => draft.marked_published_at).map((draft) => [draft.review_id, draft.marked_published_at as string]),
  );
  const answered = reviews.filter((review) => review.status === "replied" || publishedByReview.has(review.id));
  const responseMinutes = answered.flatMap((review) => {
    const publishedAt = publishedByReview.get(review.id);
    if (!publishedAt) return [];
    const minutes = differenceInMinutes(parseISO(publishedAt), parseISO(review.review_date));
    return Number.isFinite(minutes) && minutes >= 0 ? [minutes] : [];
  });
  const reviewDays = new Map<string, { total: number; count: number }>();
  const bucketByMonth = differenceInMinutes(parseISO(`${endDate}T00:00:00Z`), parseISO(`${startDate}T00:00:00Z`)) > 90 * 24 * 60;
  for (const review of reviews) {
    const parsedDate = parseISO(review.review_date);
    if (Number.isNaN(parsedDate.valueOf())) continue;
    const bucket = format(parsedDate, bucketByMonth ? "yyyy-MM" : "yyyy-MM-dd");
    const current = reviewDays.get(bucket) ?? { total: 0, count: 0 };
    current.total += review.rating;
    current.count += 1;
    reviewDays.set(bucket, current);
  }

  const negativeIds = new Set(reviews.filter((review) => review.rating <= 3).map((review) => review.id));
  const negativeReviewCount = negativeIds.size;
  const complaintCounts = new Map<string, number>();
  const praiseCounts = new Map<string, number>();
  const negativeTopicReviewIds = new Set<string>();
  for (const topic of topics) {
    if (!reviewById.has(topic.review_id)) continue;
    if (topic.sentiment < -0.15 && negativeIds.has(topic.review_id)) {
      complaintCounts.set(topic.topic, (complaintCounts.get(topic.topic) ?? 0) + 1);
      negativeTopicReviewIds.add(topic.review_id);
    } else if (topic.sentiment > 0.15) {
      praiseCounts.set(topic.topic, (praiseCounts.get(topic.topic) ?? 0) + 1);
    }
  }

  const sortedTopics = (counts: Map<string, number>) => [...counts.entries()]
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic))
    .slice(0, 5);
  const negativeDenominator = negativeReviewCount;
  const whatToLookAt = sortedTopics(complaintCounts).slice(0, 3).map(({ topic, count }) => {
    const label = topicLabels[topic] ?? topic;
    return `${label} came up in ${count} of ${negativeDenominator} negative reviews.`;
  });
  if (!negativeDenominator && !whatToLookAt.length && reviews.length) {
    whatToLookAt.push("No recurring negative themes stand out in this date range.");
  }
  if (negativeTopicReviewIds.size && negativeTopicReviewIds.size < negativeDenominator) {
    whatToLookAt.push(`${negativeTopicReviewIds.size} of ${negativeDenominator} negative reviews mention a tracked topic.`);
  }

  const languageCounts = new Map<string, number>();
  for (const review of reviews) languageCounts.set(review.language, (languageCounts.get(review.language) ?? 0) + 1);
  const average = reviews.length ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length : null;

  return {
    reviewCount: reviews.length,
    responseRate: reviews.length ? answered.length / reviews.length : 0,
    averageRating: average === null ? null : Math.round(average * 100) / 100,
    averageResponseHours: responseMinutes.length
      ? Math.round((responseMinutes.reduce((sum, minutes) => sum + minutes, 0) / responseMinutes.length / 60) * 10) / 10
      : null,
    ratingTrend: [...reviewDays.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, data]) => ({
      date,
      averageRating: Math.round(data.total / data.count * 100) / 100,
      reviewCount: data.count,
    })),
    praisedTopics: sortedTopics(praiseCounts),
    complaintTopics: sortedTopics(complaintCounts),
    languages: [...languageCounts.entries()].map(([language, count]) => ({ language, count })).sort((a, b) => b.count - a.count),
    whatToLookAt,
  };
}
