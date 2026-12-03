import { describe, expect, it } from "vitest";
import { buildReviewInsights } from "@/lib/reviews/insights";
import { detectUrgency, reviewTriageSchema, ruleBasedTriage } from "@/lib/reviews/triage";

describe("review triage", () => {
  it("flags food poisoning reports and legal threats with a reason", () => {
    const foodSafety = ruleBasedTriage(1, "We got food poisoning from the chicken and were sick for two days.");
    const legalThreat = ruleBasedTriage(2, "I will contact my lawyer and file a lawsuit over this.");

    expect(foodSafety.urgency).toBe("high");
    expect(foodSafety.urgencyReason).toMatch(/food poisoning/i);
    expect(legalThreat.urgency).toBe("high");
    expect(legalThreat.urgencyReason).toMatch(/legal action/i);
  });

  it("does not flag an ordinary low-rating complaint about slow service", () => {
    expect(detectUrgency("The service was slow and we waited twenty minutes.", 2)).toEqual({
      urgency: "none",
      urgencyReason: null,
    });
  });

  it("validates the sentiment range and requires a reason for urgent reviews", () => {
    expect(reviewTriageSchema.safeParse({ sentiment: 1.2, topics: [], urgency: "high", urgencyReason: "Safety issue." }).success).toBe(false);
    expect(reviewTriageSchema.safeParse({ sentiment: -0.5, topics: [], urgency: "high", urgencyReason: null }).success).toBe(false);
  });
});

describe("review insights", () => {
  it("calculates ratings, response metrics, topic counts, and language totals", () => {
    const insights = buildReviewInsights([
      { id: "one", location_id: "loc", rating: 5, language: "en", status: "replied", review_date: "2026-11-02T10:00:00.000Z", created_at: "2026-11-02T10:00:00.000Z" },
      { id: "two", location_id: "loc", rating: 3, language: "pt", status: "needs_reply", review_date: "2026-11-03T10:00:00.000Z", created_at: "2026-11-03T10:00:00.000Z" },
      { id: "three", location_id: "loc", rating: 1, language: "en", status: "replied", review_date: "2026-11-04T10:00:00.000Z", created_at: "2026-11-04T10:00:00.000Z" },
    ], [
      { review_id: "one", topic: "staff", sentiment: 0.8 },
      { review_id: "three", topic: "wait time", sentiment: -0.7 },
    ], [
      { review_id: "one", marked_published_at: "2026-11-02T12:00:00.000Z" },
      { review_id: "three", marked_published_at: "2026-11-04T14:00:00.000Z" },
    ], "2026-11-01", "2026-11-30");

    expect(insights.reviewCount).toBe(3);
    expect(insights.averageRating).toBe(3);
    expect(insights.responseRate).toBeCloseTo(2 / 3);
    expect(insights.averageResponseHours).toBe(3);
    expect(insights.praisedTopics).toEqual([{ topic: "staff", count: 1 }]);
    expect(insights.complaintTopics).toEqual([{ topic: "wait time", count: 1 }]);
    expect(insights.languages).toEqual([{ language: "en", count: 2 }, { language: "pt", count: 1 }]);
    expect(insights.whatToLookAt[0]).toBe("Wait time came up in 1 of 2 negative reviews.");
  });
});
