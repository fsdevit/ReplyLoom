import { z } from "zod";

const optionalUrl = z.string().url().optional().or(z.literal(""));
const optionalString = z.string().optional().or(z.literal(""));

export const serverEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("https://replymosaic.online"),
  NEXT_PUBLIC_ANALYTICS_SCRIPT_URL: optionalUrl,
  NEXT_PUBLIC_GTM_ID: z.string().regex(/^GTM-[A-Z0-9]+$/u).optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  STRIPE_SECRET_KEY: optionalString,
  STRIPE_WEBHOOK_SECRET: optionalString,
  STRIPE_PRICE_PRO_MONTHLY: optionalString,
  STRIPE_PRICE_PRO_YEARLY: optionalString,
  STRIPE_PRICE_MULTI_MONTHLY: optionalString,
  STRIPE_PRICE_MULTI_YEARLY: optionalString,
  RESEND_API_KEY: optionalString,
  EMAIL_FROM: optionalString,
  CONTACT_TO: optionalString,
  AI_PROVIDER: z.enum(["anthropic", "openai"]).optional(),
  ANTHROPIC_API_KEY: optionalString,
  OPENAI_API_KEY: optionalString,
  UPSTASH_REDIS_REST_URL: optionalUrl,
  UPSTASH_REDIS_REST_TOKEN: optionalString,
  CRON_SECRET: optionalString,
  GOOGLE_BUSINESS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  GOOGLE_CLIENT_ID: optionalString,
  GOOGLE_CLIENT_SECRET: optionalString,
  GOOGLE_TOKEN_ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/).optional().or(z.literal("")),
  RLS_TEST_USER_A_EMAIL: optionalString,
  RLS_TEST_USER_A_PASSWORD: optionalString,
  RLS_TEST_USER_B_EMAIL: optionalString,
  RLS_TEST_USER_B_PASSWORD: optionalString,
  E2E_SIGNUP_EMAIL: optionalString,
  E2E_SIGNUP_PASSWORD: optionalString,
  E2E_WORKFLOW_EMAIL: optionalString,
  E2E_WORKFLOW_PASSWORD: optionalString,
  E2E_DELETE_TEST_EMAIL: optionalString,
  E2E_DELETE_TEST_PASSWORD: optionalString,
  E2E_RUN_FULL_WORKFLOW: z.enum(["true", "false"]).default("false"),
  E2E_RUN_URGENT_ALERTS: z.enum(["true", "false"]).default("false"),
  E2E_RUN_STRIPE_CHECKOUT: z.enum(["true", "false"]).default("false"),
  E2E_ALLOW_ACCOUNT_DELETE: z.enum(["true", "false"]).default("false"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${details}`);
  }
  return parsed.data;
}

export function getMissingEnvMessage(keys: string[]) {
  return `This feature is not configured yet. Add ${keys.join(", ")} to your server environment and try again.`;
}
