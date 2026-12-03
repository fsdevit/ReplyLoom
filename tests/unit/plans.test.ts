import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getPlanLimits, hasActivePlan, PLAN_LIMITS } from "@/lib/plans";

describe("plan entitlements", () => {
  it("keeps the Free plan at one location and five monthly replies", () => {
    expect(PLAN_LIMITS.free).toEqual({
      locations: 1,
      repliesPerMonth: 5,
      toneTraining: false,
      monthlyReport: false,
      team: false,
    });
  });

  it("uses Pro subscription quantity for location capacity and Multi caps at five", () => {
    expect(getPlanLimits("pro", 3).locationLimit).toBe(3);
    expect(getPlanLimits("multi", 12).locationLimit).toBe(5);
    expect(getPlanLimits("unknown").locationLimit).toBe(1);
    expect(PLAN_LIMITS.pro).toMatchObject({
      repliesPerMonth: null,
      toneTraining: true,
      monthlyReport: true,
      team: true,
    });
    expect(PLAN_LIMITS.multi.locations).toBe(5);
  });

  it("keeps paid access through an active period when a payment is past due", () => {
    expect(hasActivePlan("pro", "past_due", new Date(Date.now() + 60_000).toISOString())).toBe(true);
    expect(hasActivePlan("pro", "past_due", new Date(Date.now() - 60_000).toISOString())).toBe(false);
    expect(hasActivePlan("free", "active", null)).toBe(false);
  });
});
