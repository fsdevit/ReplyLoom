import { z } from "zod";

const businessTypes = ["restaurant", "dental clinic", "salon", "hotel", "gym", "local shop", "other"] as const;
const languageCodes = ["en", "es", "pt", "fr", "de", "it", "ja", "zh", "ar", "hi", "nl", "ru", "sv", "tr"] as const;

const businessStep = z.object({
  step: z.literal(1),
  name: z.string().trim().min(2, "Enter your business name.").max(120),
  type: z.enum(businessTypes),
  city: z.string().trim().min(1, "Enter your city.").max(120),
  languages: z.array(z.enum(languageCodes)).min(1, "Choose at least one language.").max(8),
}).strict();

const locationStep = z.object({
  step: z.literal(2),
  name: z.string().trim().min(2, "Enter a location name.").max(120),
  address: z.string().trim().max(300),
  googleReviewUrl: z.string().trim().max(2048).nullish().transform((value) => value || null).refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:"
        && (url.hostname === "google.com"
          || url.hostname.endsWith(".google.com")
          || url.hostname === "g.page"
          || url.hostname === "maps.app.goo.gl");
    } catch {
      return false;
    }
  }, "Enter a secure Google review link."),
}).strict();

const toneStep = z.object({
  step: z.literal(3),
  tone: z.enum(["warm", "professional", "playful", "concise"]),
  doList: z.array(z.string().trim().min(1).max(200)).max(10),
  dontList: z.array(z.string().trim().min(1).max(200)).max(10),
  signature: z.string().trim().max(160),
  ownerName: z.string().trim().max(100),
  sampleReplies: z.array(z.string().trim().max(600)).length(3),
  defaultLength: z.enum(["short", "medium"]),
}).strict();

const completionStep = z.object({
  step: z.literal(4),
  choice: z.enum(["add", "skip"]),
}).strict();

export const onboardingStepSchema = z.discriminatedUnion("step", [
  businessStep,
  locationStep,
  toneStep,
  completionStep,
]);

export type OnboardingStepInput = z.infer<typeof onboardingStepSchema>;
export type BusinessType = (typeof businessTypes)[number];
export type SupportedLanguage = (typeof languageCodes)[number];
