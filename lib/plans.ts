import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const PLAN_LIMITS = {
  free: {
    locations: 1,
    repliesPerMonth: 5,
    toneTraining: false,
    monthlyReport: false,
    team: false,
  },
  pro: {
    locations: 1,
    repliesPerMonth: null,
    toneTraining: true,
    monthlyReport: true,
    team: true,
  },
  multi: {
    locations: 5,
    repliesPerMonth: null,
    toneTraining: true,
    monthlyReport: true,
    team: true,
  },
} as const;

export type PlanName = keyof typeof PLAN_LIMITS;
export type PlanFeature = "toneTraining" | "monthlyReport" | "team";

export class PlanLimitError extends Error {
  readonly code = "plan_limit_reached";

  constructor(message: string) {
    super(message);
    this.name = "PlanLimitError";
  }
}

export function isPlanName(value: string): value is PlanName {
  return Object.prototype.hasOwnProperty.call(PLAN_LIMITS, value);
}

export function hasActivePlan(plan: string, status: string, currentPeriodEnd: string | null) {
  if (!isPlanName(plan) || plan === "free") return false;
  if (status === "active" || status === "trialing") return true;
  return status === "past_due" && currentPeriodEnd !== null && Date.parse(currentPeriodEnd) > Date.now();
}

export function getPlanLimits(plan: string, locationQuantity = 1) {
  const selectedPlan: PlanName = isPlanName(plan) ? plan : "free";
  const limits = PLAN_LIMITS[selectedPlan];
  return {
    plan: selectedPlan,
    ...limits,
    locationLimit: selectedPlan === "pro" ? Math.max(1, locationQuantity) : limits.locations,
  };
}

async function resolvePlanOwner(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
  businessId?: string,
) {
  if (businessId) {
    const { data: business, error } = await admin.from("businesses").select("owner_id").eq("id", businessId).maybeSingle();
    if (error) throw error;
    if (business) return business.owner_id;
  }
  const { data: ownedBusiness, error: ownedError } = await admin.from("businesses")
    .select("id")
    .eq("owner_id", userId)
    .limit(1)
    .maybeSingle();
  if (ownedError) throw ownedError;
  if (ownedBusiness) return userId;

  const { data: membership, error: membershipError } = await admin.from("team_members")
    .select("business_id")
    .eq("user_id", userId)
    .eq("role", "manager")
    .eq("status", "active")
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (membershipError) throw membershipError;
  if (!membership) return userId;
  const { data: business, error: businessError } = await admin.from("businesses")
    .select("owner_id")
    .eq("id", membership.business_id)
    .maybeSingle();
  if (businessError) throw businessError;
  return business?.owner_id ?? userId;
}

export async function getPlan(userId: string, businessId?: string) {
  const admin = createSupabaseAdminClient();
  const planOwnerId = await resolvePlanOwner(admin, userId, businessId);
  const { data, error } = await admin
    .from("plans_state")
    .select("plan, location_limit, status, current_period_end, cancel_at_period_end, stripe_customer_id, stripe_subscription_id")
    .eq("user_id", planOwnerId)
    .maybeSingle();
  if (error) throw error;

  const effectivePlan: PlanName = data && hasActivePlan(data.plan, data.status, data.current_period_end)
    ? data.plan
    : "free";
  const limits = getPlanLimits(effectivePlan, data?.location_limit ?? 1);
  return {
    userId: planOwnerId,
    ...limits,
    status: data?.status ?? "active",
    currentPeriodEnd: data?.current_period_end ?? null,
    cancelAtPeriodEnd: data?.cancel_at_period_end ?? false,
    stripeCustomerId: data?.stripe_customer_id ?? null,
    stripeSubscriptionId: data?.stripe_subscription_id ?? null,
  };
}

export async function assertPlanFeature(userId: string, feature: PlanFeature, businessId?: string) {
  const plan = await getPlan(userId, businessId);
  if (!plan[feature]) {
    const featureName = feature === "toneTraining"
      ? "Tone training"
      : feature === "monthlyReport"
        ? "Monthly reports"
        : "Team access";
    throw new PlanLimitError(`${featureName} is included with Pro and Multi. Upgrade your plan to use this feature.`);
  }
  return plan;
}

export async function assertCanAddLocation(userId: string) {
  const plan = await getPlan(userId);
  const admin = createSupabaseAdminClient();
  const { data: businesses, error: businessError } = await admin
    .from("businesses")
    .select("id")
    .eq("owner_id", userId);
  if (businessError) throw businessError;
  const businessIds = (businesses ?? []).map((business) => business.id);
  let locationCount = 0;
  if (businessIds.length > 0) {
    const { count, error: locationError } = await admin
      .from("locations")
      .select("id", { count: "exact", head: true })
      .in("business_id", businessIds);
    if (locationError) throw locationError;
    locationCount = count ?? 0;
  }
  if (locationCount >= plan.locationLimit) {
    throw new PlanLimitError(`Your ${plan.plan === "free" ? "Free" : plan.plan === "pro" ? "Pro" : "Multi"} plan includes ${plan.locationLimit} location${plan.locationLimit === 1 ? "" : "s"}. Upgrade your plan to add another.`);
  }
  return plan;
}

export async function assertCanGenerateReply(userId: string) {
  const plan = await getPlan(userId);
  if (plan.repliesPerMonth === null) return plan;

  const currentMonth = `${new Date().toISOString().slice(0, 7)}-01`;
  const admin = createSupabaseAdminClient();
  const { data: usage, error } = await admin
    .from("usage")
    .select("replies_generated")
    .eq("user_id", userId)
    .eq("period", currentMonth)
    .maybeSingle();
  if (error) throw error;
  if ((usage?.replies_generated ?? 0) >= plan.repliesPerMonth) {
    throw new PlanLimitError(`You’ve used all ${plan.repliesPerMonth} replies on the Free plan this month. Upgrade your plan to keep generating replies.`);
  }
  return plan;
}
