"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { Button, Input, Label, Select, Textarea } from "@/components/ui";
import { onboardingStepSchema, type SupportedLanguage } from "@/lib/onboarding/schema";

const languageOptions: { code: SupportedLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "pt", label: "Portuguese" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "ja", label: "Japanese" },
  { code: "zh", label: "Chinese" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "nl", label: "Dutch" },
  { code: "ru", label: "Russian" },
  { code: "sv", label: "Swedish" },
  { code: "tr", label: "Turkish" },
];

export type OnboardingInitialData = {
  business: { name: string; type: string; city: string; languages: string[] } | null;
  location: { name: string; address: string; googleReviewUrl: string } | null;
  toneProfile: {
    tone: string;
    doList: string[];
    dontList: string[];
    signature: string;
    ownerName: string;
    sampleReplies: string[];
    defaultLength: string;
  } | null;
};

export function OnboardingWizard({
  canTrainTone,
  initialData,
  initialStep,
}: {
  canTrainTone: boolean;
  initialData: OnboardingInitialData;
  initialStep: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState(initialStep);
  const [businessName, setBusinessName] = useState(initialData.business?.name ?? "");
  const [businessType, setBusinessType] = useState(initialData.business?.type ?? "restaurant");
  const [city, setCity] = useState(initialData.business?.city ?? "");
  const [languages, setLanguages] = useState<string[]>(initialData.business?.languages ?? ["en"]);
  const [locationName, setLocationName] = useState(initialData.location?.name ?? "");
  const [address, setAddress] = useState(initialData.location?.address ?? "");
  const [googleReviewUrl, setGoogleReviewUrl] = useState(initialData.location?.googleReviewUrl ?? "");
  const [tone, setTone] = useState(initialData.toneProfile?.tone ?? "warm");
  const [doList, setDoList] = useState(initialData.toneProfile?.doList.join("\n") ?? "");
  const [dontList, setDontList] = useState(initialData.toneProfile?.dontList.join("\n") ?? "");
  const [signature, setSignature] = useState(initialData.toneProfile?.signature ?? "");
  const [ownerName, setOwnerName] = useState(initialData.toneProfile?.ownerName ?? "");
  const [sampleReplies, setSampleReplies] = useState<string[]>(initialData.toneProfile?.sampleReplies ?? ["", "", ""]);
  const [defaultLength, setDefaultLength] = useState(initialData.toneProfile?.defaultLength ?? "short");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function listFromText(value: string) {
    return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  }

  function toggleLanguage(code: string) {
    setLanguages((current) => current.includes(code)
      ? current.filter((value) => value !== code)
      : [...current, code]);
  }

  async function save(payload: unknown, nextStep?: number) {
    setErrorMessage("");
    const parsed = onboardingStepSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Check these details and try again.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await response.json() as { error?: string; next?: string };
      if (!response.ok) throw new Error(result.error || "We couldn’t save this step.");
      if (result.next) {
        router.push(result.next);
        router.refresh();
      } else if (nextStep) {
        setStep(nextStep);
        router.refresh();
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We couldn’t save this step. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function submitStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 1) {
      void save({ step: 1, name: businessName, type: businessType, city, languages }, 2);
    } else if (step === 2) {
      void save({ step: 2, name: locationName, address, googleReviewUrl }, 3);
    } else if (step === 3) {
      void save({
        step: 3,
        tone,
        doList: listFromText(doList),
        dontList: listFromText(dontList),
        signature,
        ownerName,
        sampleReplies: canTrainTone ? sampleReplies : [],
        defaultLength,
      }, 4);
    }
  }

  async function finish(choice: "add" | "skip") {
    await save({ step: 4, choice });
  }

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-7">
        <p className="text-sm font-semibold text-primary-dark dark:text-amber-300">Step {step} of 4</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Set up your business</h1>
        <p className="mt-2 text-muted">A few details help ReplyMosaic write replies that fit your business.</p>
      </header>

      <div className="mb-7" aria-label={`Setup progress, step ${step} of 4`}>
        <div className="h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={4}>
          <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${(step / 4) * 100}%` }} />
        </div>
        <p className="mt-2 text-right text-xs text-muted">{step * 25}% complete</p>
      </div>

      <div className="rounded-card border border-border bg-background p-5 shadow-soft sm:p-8">
        {errorMessage && <p role="alert" className="mb-5 rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{errorMessage}</p>}

        {step < 4 ? (
          <form className="space-y-5" onSubmit={submitStep}>
            {step === 1 && (
              <>
                <h2 className="font-display text-2xl font-semibold">Tell us about your business</h2>
                <div className="space-y-2"><Label htmlFor="business-name">Business name</Label><Input autoComplete="organization" id="business-name" maxLength={120} onChange={(event) => setBusinessName(event.target.value)} required value={businessName} /></div>
                <div className="space-y-2">
                  <Label htmlFor="business-type">Business type</Label>
                  <Select id="business-type" onChange={(event) => setBusinessType(event.target.value)} value={businessType}>
                    <option value="restaurant">Restaurant</option><option value="dental clinic">Dental clinic</option><option value="salon">Salon</option><option value="hotel">Hotel</option><option value="gym">Gym</option><option value="local shop">Local shop</option><option value="other">Other</option>
                  </Select>
                </div>
                <div className="space-y-2"><Label htmlFor="business-city">City</Label><Input autoComplete="address-level2" id="business-city" maxLength={120} onChange={(event) => setCity(event.target.value)} required value={city} /></div>
                <fieldset>
                  <legend className="text-sm font-medium">Languages your business serves</legend>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {languageOptions.map((language) => (
                      <label className="flex min-h-11 items-center gap-2 rounded-control border border-border px-3 text-sm" key={language.code}>
                        <input checked={languages.includes(language.code)} className="size-4 accent-amber-500" onChange={() => toggleLanguage(language.code)} type="checkbox" />
                        {language.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="font-display text-2xl font-semibold">Add your first location</h2>
                <div className="space-y-2"><Label htmlFor="location-name">Location name</Label><Input autoComplete="organization" id="location-name" maxLength={120} onChange={(event) => setLocationName(event.target.value)} required value={locationName} /></div>
                <div className="space-y-2"><Label htmlFor="location-address">Address</Label><Input autoComplete="street-address" id="location-address" maxLength={300} onChange={(event) => setAddress(event.target.value)} value={address} /></div>
                <div className="space-y-2">
                  <Label htmlFor="google-review-url">Google review link (optional)</Label>
                  <Input id="google-review-url" onChange={(event) => setGoogleReviewUrl(event.target.value)} placeholder="https://g.page/your-business/review" type="url" value={googleReviewUrl} />
                  <p className="text-xs leading-5 text-muted">This link is only shown as a shortcut. ReplyMosaic does not connect to or publish on Google yet.</p>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="font-display text-2xl font-semibold">Choose your reply style</h2>
                <div className="space-y-2">
                  <Label htmlFor="tone">Tone</Label>
                  <Select id="tone" onChange={(event) => setTone(event.target.value)} value={tone}>
                    <option value="warm">Warm</option><option value="professional">Professional</option><option value="playful">Playful</option><option value="concise">Concise</option>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2"><Label htmlFor="tone-do">Do (one rule per line)</Label><Textarea id="tone-do" onChange={(event) => setDoList(event.target.value)} placeholder={"Thank people for specific details\nOffer to continue privately using our published contact details"} value={doList} /></div>
                  <div className="space-y-2"><Label htmlFor="tone-dont">Don’t (one rule per line)</Label><Textarea id="tone-dont" onChange={(event) => setDontList(event.target.value)} placeholder={"Never promise refunds in a public reply\nDo not mention private customer information"} value={dontList} /></div>
                </div>
                <div className="space-y-2"><Label htmlFor="owner-name">Owner or sign-off name (optional)</Label><Input id="owner-name" maxLength={100} onChange={(event) => setOwnerName(event.target.value)} value={ownerName} /></div>
                <div className="space-y-2"><Label htmlFor="signature">Signature line (optional)</Label><Input id="signature" maxLength={160} onChange={(event) => setSignature(event.target.value)} placeholder="The team at Maple Street Cafe" value={signature} /></div>
                {canTrainTone ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Sample replies you wrote (optional)</p>
                    {sampleReplies.map((sample, index) => (
                      <Textarea aria-label={`Sample reply ${index + 1} (optional)`} key={index} maxLength={600} onChange={(event) => setSampleReplies((current) => current.map((value, itemIndex) => itemIndex === index ? event.target.value : value))} placeholder={`Sample reply ${index + 1}`} value={sample} />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-control bg-surface p-3 text-sm leading-6 text-muted">
                    Tone training with sample replies is included in Pro. <Link className="font-semibold text-primary-dark underline dark:text-amber-300" href="/pricing">View plans</Link>
                  </p>
                )}
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Reply length</legend>
                  <label className="flex min-h-11 items-center gap-2 text-sm"><input checked={defaultLength === "short"} className="size-4 accent-amber-500" name="reply-length" onChange={() => setDefaultLength("short")} type="radio" />Short (under 60 words)</label>
                  <label className="flex min-h-11 items-center gap-2 text-sm"><input checked={defaultLength === "medium"} className="size-4 accent-amber-500" name="reply-length" onChange={() => setDefaultLength("medium")} type="radio" />Medium (under 110 words)</label>
                </fieldset>
              </>
            )}

            <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">
              <Button disabled={loading || step === 1} onClick={() => setStep(step - 1)} type="button" variant="outline">Back</Button>
              <Button disabled={loading} type="submit">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Save and continue</Button>
            </div>
          </form>
        ) : (
          <div>
            <h2 className="font-display text-2xl font-semibold">Ready to add reviews?</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Your business details, location, and reply style are saved. Add reviews now or skip this step and come back later.</p>
            <p className="mt-4 rounded-control bg-surface p-3 text-sm leading-6 text-muted">ReplyMosaic drafts responses for you to check. It won’t post a reply automatically.</p>
            <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-border pt-5">
              <Button disabled={loading} onClick={() => setStep(3)} type="button" variant="outline">Back</Button>
              <div className="flex flex-wrap gap-3">
                <Button disabled={loading} onClick={() => void finish("skip")} type="button" variant="ghost">Skip for now</Button>
                <Button disabled={loading} onClick={() => void finish("add")} type="button">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Add reviews now</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-muted">Each step is saved before you continue.</p>
    </section>
  );
}
