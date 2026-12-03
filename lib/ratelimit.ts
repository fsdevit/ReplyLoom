import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getServerEnv } from "@/lib/env";

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimitKey(scope: string, ipAddress: string) {
  const digest = createHash("sha256").update(ipAddress).digest("hex");
  return `${scope}:${digest}`;
}

export function requestIp(request: Request) {
  const trusted = request.headers.get("x-real-ip");
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return trusted || forwarded || "unknown";
}

export async function checkRateLimit(
  key: string,
  options: { limit: number; window: "1 d" | "1 h" },
): Promise<{ success: boolean; retryAfter: number }> {
  const env = getServerEnv();
  const windowMs = options.window === "1 d" ? 86_400_000 : 3_600_000;

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    const limiter = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(options.limit, options.window),
      prefix: "replymosaic:rate-limit",
    });
    const result = await limiter.limit(key);
    return {
      success: result.success,
      retryAfter: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
    };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Shared rate limiting is not configured. Set the Upstash Redis environment variables.");
  }

  const now = Date.now();
  const bucket = memoryBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, retryAfter: Math.ceil(windowMs / 1000) };
  }
  if (bucket.count >= options.limit) {
    return {
      success: false,
      retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { success: true, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
}
