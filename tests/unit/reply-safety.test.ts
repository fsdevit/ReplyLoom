import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ai", () => ({
  generateDemoReply: vi.fn(async () => ({ reply: "Thank you for sharing your feedback. We appreciate your visit." })),
}));

import { POST as demoReplyPost } from "@/app/api/demo/reply/route";
import { buildReplyPrompt } from "@/lib/replies/prompt";
import { demoReplySchema } from "@/lib/replies/schema";
import { parsePastedReviews } from "@/lib/reviews/import";
import { redactPrivateContactDetails } from "@/lib/reviews/privacy";

describe("review privacy and reply limits", () => {
  it("removes email addresses and phone numbers without changing dates", () => {
    const text = redactPrivateContactDetails("Call me at +1 (415) 555-0132 or alex@example.com; I visited on 2026-12-03.");
    expect(text).not.toContain("+1 (415) 555-0132");
    expect(text).not.toContain("alex@example.com");
    expect(text).toContain("[phone number removed]");
    expect(text).toContain("[email removed]");
    expect(text).toContain("2026-12-03");
  });

  it("accepts a short demo reply and rejects overlong or private-contact output", () => {
    expect(demoReplySchema.safeParse({ reply: Array.from({ length: 64 }, () => "Thanks").join(" ") }).success).toBe(true);
    expect(demoReplySchema.safeParse({ reply: Array.from({ length: 65 }, () => "Thanks").join(" ") }).success).toBe(false);
    expect(demoReplySchema.safeParse({ reply: "Call us at 415-555-0132 for help." }).success).toBe(false);
    expect(demoReplySchema.safeParse({ reply: "Email alex@example.com for help." }).success).toBe(false);
  });

  it("allows rating-only reviews and tells the generator not to invent visit details", () => {
    const [review] = parsePastedReviews("Author: Jamie\nRating: 5 stars");
    expect(review).toEqual({ author: "Jamie", rating: 5, reviewDate: "", text: "" });
    const prompt = buildReplyPrompt({
      review: "",
      rating: 5,
      language: "und",
      businessType: "restaurant",
      toneProfile: {
        tone: "warm",
        do_list: [],
        dont_list: [],
        signature: "",
        owner_name: "",
        sample_replies: [],
        default_length: "short",
      },
      previousOpenings: [],
    });
    expect(prompt).toContain("The review contains no written details.");
    expect(prompt).toContain("do not invent a visit, service, or customer detail.");
  });

  it("preserves long review context while redacting phone numbers", () => {
    const longReview = `${"The visit was pleasant. ".repeat(180)}Please call 415-555-0132.`;
    const prompt = buildReplyPrompt({
      review: longReview,
      rating: 4,
      language: "en",
      businessType: "restaurant",
      toneProfile: {
        tone: "warm",
        do_list: [],
        dont_list: [],
        signature: "",
        owner_name: "",
        sample_replies: [],
        default_length: "short",
      },
      previousOpenings: [],
    });
    expect(prompt).toContain("The visit was pleasant.");
    expect(prompt).not.toContain("415-555-0132");
    expect(prompt).toContain("Never invent facts");
    expect(prompt.length).toBeGreaterThan(4000);
  });

  it("enforces the public demo's three-request limit without calling an external AI service", async () => {
    const ip = `unit-${randomUUID()}`;
    const makeRequest = () => new Request("http://localhost/api/demo/reply", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": ip },
      body: JSON.stringify({ review: "Friendly staff and a lovely meal.", rating: 5, businessType: "restaurant" }),
    });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await demoReplyPost(makeRequest());
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ isDemo: true });
    }

    const limited = await demoReplyPost(makeRequest());
    expect(limited.status).toBe(429);

    const oversized = await demoReplyPost(new Request("http://localhost/api/demo/reply", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": `oversized-${randomUUID()}` },
      body: JSON.stringify({ review: "A".repeat(1001), rating: 5, businessType: "restaurant" }),
    }));
    expect(oversized.status).toBe(400);

    const oversizedBody = await demoReplyPost(new Request("http://localhost/api/demo/reply", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": `oversized-body-${randomUUID()}` },
      body: JSON.stringify({ review: "A".repeat(9000), rating: 5, businessType: "restaurant" }),
    }));
    expect(oversizedBody.status).toBe(413);
  });
});
