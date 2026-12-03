"use client";

import { createBrowserClient } from "@supabase/ssr";
import { z } from "zod";

const publicConfigSchema = z.object({
  url: z.string().url(),
  anonKey: z.string().min(1),
});

export function createSupabaseBrowserClient() {
  const parsed = publicConfigSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!parsed.success) {
    const missing = [
      !process.env.NEXT_PUBLIC_SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL",
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    ].filter((value): value is string => Boolean(value));
    throw new Error(
      missing.length
        ? `This feature is not configured yet. Add ${missing.join(", ")} to your server environment and try again.`
        : "Supabase browser configuration is invalid.",
    );
  }
  return createBrowserClient(parsed.data.url, parsed.data.anonKey);
}
