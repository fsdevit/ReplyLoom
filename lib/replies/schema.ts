import { z } from "zod";
import { containsPrivateContactDetails } from "@/lib/reviews/privacy";

function wordCount(value: string) {
  return value.trim().split(/\s+/u).filter(Boolean).length;
}

export function createReplyVariantsSchema(maxWords: number) {
  const reply = z.string().trim().min(1).max(1200).superRefine((value, context) => {
    if (wordCount(value) >= maxWords) {
      context.addIssue({
        code: "custom",
        message: `Each reply must be under ${maxWords} words.`,
      });
    }
  });

  return z.object({
    variants: z.tuple([reply, reply, reply]),
  }).strict();
}

export const demoReplySchema = z.object({
  reply: z.string().trim().min(1).max(700).superRefine((value, context) => {
    if (wordCount(value) >= 65) {
      context.addIssue({ code: "custom", message: "The demo reply must be under 65 words." });
    }
    if (containsPrivateContactDetails(value)) {
      context.addIssue({ code: "custom", message: "The demo reply cannot include private contact details." });
    }
  }),
}).strict();

export const replyDraftSchema = z.object({
  variant: z.number().int().min(1).max(3),
  body: z.string().trim().min(1).max(1200),
  chosen: z.boolean().default(false),
}).strict();

export type ReplyVariants = z.infer<ReturnType<typeof createReplyVariantsSchema>>;
