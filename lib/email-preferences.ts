import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { getMissingEnvMessage, getServerEnv } from "@/lib/env";

export const EMAIL_PREFERENCE_KEYS = ["urgent_alerts", "monthly_reports", "unanswered_reminders"] as const;
export type EmailPreferenceKey = typeof EMAIL_PREFERENCE_KEYS[number];

function signatureFor(value: string) {
  const secret = getServerEnv().CRON_SECRET;
  if (!secret) throw new Error(getMissingEnvMessage(["CRON_SECRET"]));
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createEmailUnsubscribeToken(userId: string, preference: EmailPreferenceKey) {
  const value = `${userId}:${preference}`;
  return `${Buffer.from(value).toString("base64url")}.${signatureFor(value)}`;
}

export function verifyEmailUnsubscribeToken(token: string) {
  const [encoded, suppliedSignature, extra] = token.split(".");
  if (!encoded || !suppliedSignature || extra) return null;
  let value: string;
  try {
    value = Buffer.from(encoded, "base64url").toString("utf8");
  } catch {
    return null;
  }
  const [userId, preference, trailing] = value.split(":");
  if (!userId || !EMAIL_PREFERENCE_KEYS.includes(preference as EmailPreferenceKey) || trailing) return null;
  let expectedSignature: string;
  try {
    expectedSignature = signatureFor(value);
  } catch {
    return null;
  }
  const expected = Buffer.from(expectedSignature);
  const supplied = Buffer.from(suppliedSignature);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  return { userId, preference: preference as EmailPreferenceKey };
}

export function emailUnsubscribeUrl(userId: string, preference: EmailPreferenceKey) {
  const baseUrl = getServerEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
  const token = createEmailUnsubscribeToken(userId, preference);
  return `${baseUrl}/api/email/unsubscribe?token=${encodeURIComponent(token)}`;
}
