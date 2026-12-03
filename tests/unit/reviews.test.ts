import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createReviewDedupeHash } from "@/lib/reviews/dedupe";
import { normalizeImportedDate, parsePastedReviews, parseRatingValue } from "@/lib/reviews/import";
import { detectReviewLanguage } from "@/lib/reviews/language";

describe("review import helpers", () => {
  it("parses labelled review blocks and normalizes their dates and ratings", () => {
    const parsed = parsePastedReviews([
      "Author: Jamie",
      "Rating: 5 stars",
      "Date: 2026-04-15",
      "Text: The team made dinner feel special.",
      "",
      "Author: Morgan",
      "Rating: 3/5",
      "Text: Good meal, but we waited a long time.",
    ].join("\n"));

    expect(parsed).toEqual([
      { author: "Jamie", rating: 5, reviewDate: "2026-04-15", text: "The team made dinner feel special." },
      { author: "Morgan", rating: 3, reviewDate: "", text: "Good meal, but we waited a long time." },
    ]);
  });

  it("recognizes star symbols and rejects dates that cannot be parsed", () => {
    expect(parseRatingValue("★★★★☆")).toBe(4);
    expect(normalizeImportedDate("not a date")).toBe("");
  });

  it("preserves a rating-only review with no written text", () => {
    expect(parsePastedReviews("Author: Morgan\nRating: ★★★★★")).toEqual([
      { author: "Morgan", rating: 5, reviewDate: "", text: "" },
    ]);
  });

  it("deduplicates equivalent author, date, and review text despite whitespace and letter case", () => {
    const first = createReviewDedupeHash("Jamie", "2026-04-15", "Loved the friendly team.");
    const same = createReviewDedupeHash("  JAMIE ", "2026-04-15", "Loved   the friendly team. ");
    const differentDate = createReviewDedupeHash("Jamie", "2026-04-16", "Loved the friendly team.");

    expect(same).toBe(first);
    expect(differentDate).not.toBe(first);
  });
});

describe("review language detection", () => {
  it.each([
    ["The staff were kind, the room was comfortable, and breakfast was excellent.", "en"],
    ["A equipe foi muito atenciosa, a comida estava deliciosa e voltaremos em breve.", "pt"],
    ["El personal fue muy amable, la comida estaba deliciosa y volveremos pronto.", "es"],
  ])("detects the language for a %s review", (text, expected) => {
    expect(detectReviewLanguage(text)).toBe(expected);
  });
});
