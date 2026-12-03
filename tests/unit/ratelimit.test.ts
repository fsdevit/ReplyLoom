import { describe, expect, it } from "vitest";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";

describe("public rate limiting", () => {
  it("limits requests within a window", async () => {
    const key = `${rateLimitKey("unit", "192.0.2.1")}:${Date.now()}`;
    const options = { limit: 2, window: "1 h" as const };

    await expect(checkRateLimit(key, options)).resolves.toMatchObject({ success: true });
    await expect(checkRateLimit(key, options)).resolves.toMatchObject({ success: true });
    await expect(checkRateLimit(key, options)).resolves.toMatchObject({ success: false });
  });

  it("does not include a raw IP address in a rate-limit key", () => {
    const key = rateLimitKey("demo", "192.0.2.5");
    expect(key).toMatch(/^demo:[a-f0-9]{64}$/);
    expect(key).not.toContain("192.0.2.5");
  });
});
