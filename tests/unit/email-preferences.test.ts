import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { createEmailUnsubscribeToken, verifyEmailUnsubscribeToken } from "@/lib/email-preferences";
import { wrapReplyMosaicEmail } from "@/lib/email-template";

const originalSecret = process.env.CRON_SECRET;

afterEach(() => {
  if (originalSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalSecret;
});

describe("email preferences and templates", () => {
  it("verifies signed one-click unsubscribe links for a single email category", () => {
    process.env.CRON_SECRET = "test-secret";
    const token = createEmailUnsubscribeToken("e8c952a2-44bc-4625-8392-d5d0ba2be4bd", "unanswered_reminders");
    expect(verifyEmailUnsubscribeToken(token)).toEqual({
      userId: "e8c952a2-44bc-4625-8392-d5d0ba2be4bd",
      preference: "unanswered_reminders",
    });
    expect(verifyEmailUnsubscribeToken(`${token}x`)).toBeNull();
  });

  it("renders accessible branded HTML and plain text with unsubscribe details", () => {
    const email = wrapReplyMosaicEmail({
      bodyHtml: "<p>Review reminders are ready.</p>",
      bodyText: "Review reminders are ready.",
      unsubscribeUrl: "https://replymosaic.example/unsubscribe",
    });
    expect(email.html).toContain("ReplyMosaic");
    expect(email.html).toContain("prefers-color-scheme:dark");
    expect(email.html).toContain("Unsubscribe from these emails");
    expect(email.text).toContain("Unsubscribe: https://replymosaic.example/unsubscribe");
  });
});
