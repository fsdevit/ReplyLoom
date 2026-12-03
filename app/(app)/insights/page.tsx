import type { Metadata } from "next";
import { format, subDays } from "date-fns";
import { z } from "zod";
import { InsightsDashboard } from "@/components/app/insights-dashboard";
import { loadInsights } from "@/lib/reviews/insights-server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Insights", robots: { index: false, follow: false } };

const querySchema = z.object({
  locationId: z.string().uuid().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export default async function InsightsPage({ searchParams }: {
  searchParams: Promise<{ locationId?: string; startDate?: string; endDate?: string }>;
}) {
  const params = querySchema.safeParse(await searchParams);
  const endDate = format(new Date(), "yyyy-MM-dd");
  const defaultStart = format(subDays(new Date(), 29), "yyyy-MM-dd");
  if (!params.success || (params.data.startDate && params.data.endDate && params.data.startDate > params.data.endDate)) {
    return <InsightsError message="Choose a valid date range and location, then try again." />;
  }

  const query = {
    locationId: params.data.locationId,
    startDate: params.data.startDate ?? defaultStart,
    endDate: params.data.endDate ?? endDate,
  };
  const supabase = await createSupabaseServerClient();
  try {
    const result = await loadInsights(supabase, query);
    return <InsightsDashboard {...query} insights={result.insights} locations={result.locationOptions} locationId={query.locationId ?? ""} />;
  } catch (error) {
    return <InsightsError message={error instanceof Error && error.message.includes("not in your workspace") ? error.message : "We couldn’t load your insights. Check the database setup and refresh this page."} />;
  }
}

function InsightsError({ message }: { message: string }) {
  return <div className="mx-auto max-w-4xl"><h1 className="font-display text-3xl font-semibold tracking-tight">Insights</h1><p role="alert" className="mt-5 rounded-card border border-danger/30 bg-danger/5 p-4 text-sm text-danger">{message}</p></div>;
}
