import { afterEach, describe, expect, it } from "vitest";
import { isAuthorizedCronRequest } from "@/lib/cron";

const originalSecret = process.env.CRON_SECRET;

afterEach(() => {
  if (originalSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalSecret;
});

describe("scheduled job authorization", () => {
  it("rejects requests without a configured secret or a matching bearer token", () => {
    delete process.env.CRON_SECRET;
    expect(isAuthorizedCronRequest(new Request("https://replymosaic.example/api/cron/monthly-report"))).toBe(false);

    process.env.CRON_SECRET = "test-cron-secret";
    expect(isAuthorizedCronRequest(new Request("https://replymosaic.example/api/cron/monthly-report"))).toBe(false);
    expect(isAuthorizedCronRequest(new Request("https://replymosaic.example/api/cron/monthly-report", {
      headers: { Authorization: "Bearer wrong-secret" },
    }))).toBe(false);
  });

  it("accepts only the matching bearer secret", () => {
    process.env.CRON_SECRET = "test-cron-secret";
    expect(isAuthorizedCronRequest(new Request("https://replymosaic.example/api/cron/monthly-report", {
      headers: { Authorization: "Bearer test-cron-secret" },
    }))).toBe(true);
  });
});
