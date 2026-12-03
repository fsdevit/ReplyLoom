import { NextResponse } from "next/server";
import { z } from "zod";
import { generateDemoReply } from "@/lib/ai";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";

const inputSchema = z.object({
  review: z.string().trim().min(8, "Add a little more detail to the review.").max(1000),
  rating: z.number().int().min(1).max(5),
  businessType: z.enum(["restaurant", "dental clinic", "salon", "hotel", "gym", "local shop"]),
});

function requestIp(request: Request) {
  const trusted = request.headers.get("x-real-ip");
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return trusted || forwarded || "unknown";
}

const maximumRequestBytes = 8192;

async function readRequestBody(request: Request): Promise<{ body?: unknown; error?: "invalid" | "large" }> {
  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maximumRequestBytes) return { error: "large" };
  const reader = request.body?.getReader();
  if (!reader) return { error: "invalid" };

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maximumRequestBytes) {
      await reader.cancel();
      return { error: "large" };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { body: JSON.parse(new TextDecoder().decode(bytes)) as unknown };
  } catch {
    return { error: "invalid" };
  }
}

export async function POST(request: Request) {
  try {
    const limit = await checkRateLimit(rateLimitKey("demo", requestIp(request)), { limit: 3, window: "1 d" });
    if (!limit.success) {
      return NextResponse.json(
        { error: "You’ve reached today’s demo limit. Please come back tomorrow." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }

    const parsedBody = await readRequestBody(request);
    if (parsedBody.error === "large") {
      return NextResponse.json({ error: "This demo request is too large. Keep the review under 1,000 characters." }, { status: 413 });
    }
    if (parsedBody.error || !("body" in parsedBody)) {
      return NextResponse.json({ error: "Send the review details as valid JSON." }, { status: 400 });
    }
    const parsed = inputSchema.safeParse(parsedBody.body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Check the review details and try again." },
        { status: 400 },
      );
    }

    const result = await generateDemoReply(parsed.data);
    return NextResponse.json({ ...result, isDemo: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The demo could not create a reply.";
    const status = message.includes("not configured") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
