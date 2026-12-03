import { timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/env";

export function isAuthorizedCronRequest(request: Request) {
  const secret = getServerEnv().CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(authorization);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
