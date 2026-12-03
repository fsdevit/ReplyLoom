import "server-only";

import { getServerEnv } from "@/lib/env";

export function isGoogleBusinessEnabled() {
  return getServerEnv().GOOGLE_BUSINESS_ENABLED;
}

export function getGoogleOAuthConfig() {
  const env = getServerEnv();
  const missing = [
    !env.GOOGLE_CLIENT_ID && "GOOGLE_CLIENT_ID",
    !env.GOOGLE_CLIENT_SECRET && "GOOGLE_CLIENT_SECRET",
    !env.GOOGLE_TOKEN_ENCRYPTION_KEY && "GOOGLE_TOKEN_ENCRYPTION_KEY",
  ].filter((value): value is string => Boolean(value));
  if (missing.length) {
    throw new Error(`This feature is not configured yet. Add ${missing.join(", ")} to your server environment and try again.`);
  }
  return {
    clientId: env.GOOGLE_CLIENT_ID as string,
    clientSecret: env.GOOGLE_CLIENT_SECRET as string,
    encryptionKey: Buffer.from(env.GOOGLE_TOKEN_ENCRYPTION_KEY as string, "hex"),
    siteUrl: env.NEXT_PUBLIC_SITE_URL.replace(/\/$/u, ""),
  };
}
