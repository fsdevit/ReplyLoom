import { z } from "zod";

export const reviewTopicValues = [
  "service",
  "food",
  "price",
  "cleanliness",
  "wait time",
  "staff",
  "quality",
  "location",
  "other",
] as const;

export const reviewTopicSchema = z.enum(reviewTopicValues);

export const reviewTriageSchema = z.object({
  sentiment: z.number().min(-1).max(1),
  topics: z.array(z.object({
    topic: reviewTopicSchema,
    sentiment: z.number().min(-1).max(1),
  }).strict()).max(5),
  urgency: z.enum(["none", "high"]),
  urgencyReason: z.string().trim().max(500).nullable(),
}).strict().superRefine((value, context) => {
  if (value.urgency === "high" && !value.urgencyReason) {
    context.addIssue({ code: "custom", path: ["urgencyReason"], message: "Urgent reviews need a reason." });
  }
  if (new Set(value.topics.map((topic) => topic.topic)).size !== value.topics.length) {
    context.addIssue({ code: "custom", path: ["topics"], message: "A topic can only appear once per review." });
  }
});

export type ReviewTriage = z.infer<typeof reviewTriageSchema>;

const riskPatterns: { pattern: RegExp; reason: string }[] = [
  { pattern: /\b(food poisoning|foodborne illness|got sick (?:from|after) (?:the )?food|made me sick after eating)\b/i, reason: "The review reports possible food poisoning or illness." },
  { pattern: /\b(allergic reaction|allergy attack|anaphylaxis|contaminat(?:ed|ion)|unsafe|safety (?:hazard|issue|problem)|health (?:hazard|issue|problem|risk)|medical emergency|hospitalized|exposed to)\b/i, reason: "The review describes a possible health or safety problem." },
  { pattern: /\b(injur(?:y|ed|ies)|hurt me|physically harmed|burn(?:ed|t))\b/i, reason: "The review reports a possible injury." },
  { pattern: /\b(discriminat(?:ed|ion)|racist|racial slur|sexist|harassed|harassment)\b/i, reason: "The review reports possible discrimination or harassment." },
  { pattern: /\b(sue|sued|suing|lawsuit|legal action|my lawyer|attorney|file a complaint|report (?:you|this) to)\b/i, reason: "The review mentions possible legal action or a formal complaint." },
  { pattern: /\b(fraud(?:ulent)?|scam(?:med|ming)?|stole my|identity theft|charged me twice on purpose)\b/i, reason: "The review alleges possible fraud or theft." },
];

const strongNegativeLanguage = /\b(absolutely unacceptable|completely disgusting|worst (?:ever|experience)|dangerous|appalling|horrific|never again|disgusting|outrageous|beyond unacceptable)\b/i;

export function detectUrgency(text: string, rating: number): { urgency: "none" | "high"; urgencyReason: string | null } {
  for (const { pattern, reason } of riskPatterns) {
    if (pattern.test(text)) return { urgency: "high", urgencyReason: reason };
  }
  if (rating <= 2 && strongNegativeLanguage.test(text)) {
    return {
      urgency: "high",
      urgencyReason: "The low rating and very strong negative language need prompt attention.",
    };
  }
  return { urgency: "none", urgencyReason: null };
}

const topicKeywords: Record<(typeof reviewTopicValues)[number], RegExp> = {
  service: /\b(service|experience|helpful|help|attention|attentive|waiter|server)\b/i,
  food: /\b(food|meal|dish|menu|flavou?r|taste|restaurant|drink|coffee|breakfast|dinner|lunch)\b/i,
  price: /\b(price|cost|expensive|cheap|value|bill|charged|fee)\b/i,
  cleanliness: /\b(clean|dirty|cleanliness|hygiene|bathroom|restroom)\b/i,
  "wait time": /\b(wait|waiting|slow|queue|line|late|delay)\b/i,
  staff: /\b(staff|team|employee|doctor|nurse|therapist|receptionist|owner)\b/i,
  quality: /\b(quality|broken|damaged|poorly made|well made|repair)\b/i,
  location: /\b(location|parking|neighbourhood|neighborhood|easy to find|accessibility)\b/i,
  other: /.*/u,
};

export function ruleBasedTriage(rating: number, text: string): ReviewTriage {
  const expectedSentiment = [-1, -0.75, -0.45, 0, 0.45, 0.8][rating] ?? 0;
  const matchedTopics = reviewTopicValues
    .filter((topic) => topic !== "other" && topicKeywords[topic].test(text))
    .slice(0, 5);
  const topics = matchedTopics.length
    ? matchedTopics.map((topic) => ({ topic, sentiment: expectedSentiment }))
    : [{ topic: "other" as const, sentiment: expectedSentiment }];
  const urgency = detectUrgency(text, rating);
  return reviewTriageSchema.parse({
    sentiment: expectedSentiment,
    topics,
    urgency: urgency.urgency,
    urgencyReason: urgency.urgencyReason,
  });
}

export const triageBatchItemSchema = z.object({
  index: z.number().int().min(0),
  sentiment: z.number().min(-1).max(1),
  topics: z.array(z.object({
    topic: reviewTopicSchema,
    sentiment: z.number().min(-1).max(1),
  }).strict()).max(5),
  urgency: z.enum(["none", "high"]),
  urgencyReason: z.string().trim().max(500).nullable(),
}).strict().superRefine((value, context) => {
  if (value.urgency === "high" && !value.urgencyReason) {
    context.addIssue({ code: "custom", path: ["urgencyReason"], message: "Urgent reviews need a reason." });
  }
  if (new Set(value.topics.map((topic) => topic.topic)).size !== value.topics.length) {
    context.addIssue({ code: "custom", path: ["topics"], message: "A topic can only appear once per review." });
  }
});

export const triageBatchSchema = z.array(triageBatchItemSchema).min(1).max(100);
