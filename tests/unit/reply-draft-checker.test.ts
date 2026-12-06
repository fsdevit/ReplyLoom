import { describe, expect, it } from "vitest";
import { checkReplyDraft, getDraftWordCount } from "@/lib/replies/check-draft";

describe("private reply draft checker", () => {
  it("counts Unicode words and ignores whitespace-only text", () => {
    expect(getDraftWordCount("  Obrigado pela visita!  ")).toBe(3);
    expect(getDraftWordCount(" \n\t ")).toBe(0);
  });

  it("flags contact details and offers without claiming a safe reply is guaranteed", () => {
    const checks = checkReplyDraft("Email alex@example.com or call +1 (415) 555-0132 for a guaranteed free refund.");
    expect(checks.find(({ id }) => id === "contact-details")?.status).toBe("review");
    expect(checks.find(({ id }) => id === "offers")?.status).toBe("review");
    expect(checks.find(({ id }) => id === "length")?.status).toBe("clear");

    const clearChecks = checkReplyDraft("Thank you for sharing your feedback. We appreciate your visit.");
    expect(clearChecks.every(({ status }) => status === "clear")).toBe(true);
  });

  it("flags medical advice and explicit legal admissions", () => {
    const checks = checkReplyDraft("We accept legal responsibility. Our treatment plan includes medication.");
    expect(checks.find(({ id }) => id === "medical-advice")?.status).toBe("review");
    expect(checks.find(({ id }) => id === "legal-claims")?.status).toBe("review");
  });

  it("does not mistake an ISO date for a phone number", () => {
    const checks = checkReplyDraft("Thank you for visiting us on 2026-12-03. We appreciate your feedback.");
    expect(checks.find(({ id }) => id === "contact-details")?.status).toBe("clear");
  });

  it("flags replies over the suggested 60-word length", () => {
    const checks = checkReplyDraft(Array.from({ length: 61 }, () => "Thanks").join(" "));
    expect(checks.find(({ id }) => id === "length")?.status).toBe("review");
  });
});
