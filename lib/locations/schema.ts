import { z } from "zod";

export const locationCreateSchema = z.object({
  name: z.string().trim().min(1, "Enter a location name.").max(120),
  address: z.string().trim().max(300).default(""),
  googleReviewUrl: z.union([z.string().url("Enter a valid Google review link."), z.literal("")]).default(""),
}).strict();
