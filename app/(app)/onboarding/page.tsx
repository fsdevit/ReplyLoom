import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingWizard, type OnboardingInitialData } from "@/components/app/onboarding-wizard";
import { getPlan } from "@/lib/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Set up your workspace", robots: { index: false, follow: false } };

export default async function OnboardingPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/onboarding");

  const { data: businesses, error: businessError } = await supabase
    .from("businesses")
    .select("id, name, type, city, languages")
    .eq("owner_id", user.id)
    .order("created_at")
    .limit(1);
  if (businessError) return <OnboardingLoadError />;

  const business = businesses?.[0] ?? null;
  const [locationsResult, toneResult] = business
    ? await Promise.all([
      supabase.from("locations").select("name, address, google_review_url").eq("business_id", business.id).order("created_at").limit(1),
      supabase.from("tone_profiles").select("tone, do_list, dont_list, signature, owner_name, sample_replies, default_length").eq("business_id", business.id).maybeSingle(),
    ])
    : [{ data: [], error: null }, { data: null, error: null }];
  if (locationsResult.error || toneResult.error) return <OnboardingLoadError />;

  const location = locationsResult.data?.[0] ?? null;
  const toneProfile = toneResult.data;
  const initialStep = !business ? 1 : !location ? 2 : !toneProfile ? 3 : 4;
  const initialData: OnboardingInitialData = {
    business: business ? {
      name: business.name,
      type: business.type,
      city: business.city,
      languages: business.languages,
    } : null,
    location: location ? {
      name: location.name,
      address: location.address,
      googleReviewUrl: location.google_review_url ?? "",
    } : null,
    toneProfile: toneProfile ? {
      tone: toneProfile.tone,
      doList: toneProfile.do_list,
      dontList: toneProfile.dont_list,
      signature: toneProfile.signature,
      ownerName: toneProfile.owner_name,
      sampleReplies: [...toneProfile.sample_replies, "", "", ""].slice(0, 3),
      defaultLength: toneProfile.default_length,
    } : null,
  };

  const plan = await getPlan(user.id);
  return <OnboardingWizard canTrainTone={plan.toneTraining} initialData={initialData} initialStep={initialStep} />;
}

function OnboardingLoadError() {
  return (
    <section className="mx-auto max-w-2xl rounded-card border border-danger/30 bg-danger/5 p-6">
      <h1 className="font-display text-2xl font-semibold">We couldn’t load your setup</h1>
      <p className="mt-2 text-sm leading-6 text-danger">Check that your Supabase migration has been applied, then refresh this page.</p>
    </section>
  );
}
