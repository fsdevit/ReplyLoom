import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { sendContactEmail } from "@/lib/resend";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  topic: z.enum(["product", "billing", "privacy", "other"]),
  message: z.string().trim().min(15, "Add a little more detail.").max(3000),
  website: z.string().max(0).optional(),
});

function requestIp(request: Request) {
  const trusted = request.headers.get("x-real-ip");
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return trusted || forwarded || "unknown";
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send the form details as JSON." }, { status: 400 });
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your details and try again." },
      { status: 400 },
    );
  }
  if (parsed.data.website) {
    return NextResponse.json({ success: true });
  }

  try {
    const limit = await checkRateLimit(rateLimitKey("contact", requestIp(request)), { limit: 5, window: "1 h" });
    if (!limit.success) {
      return NextResponse.json(
        { error: "You’ve sent several messages recently. Please wait a little before trying again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }

    const { name, email, topic, message } = parsed.data;
    await sendContactEmail({ name, email, topic, message });
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The contact form is not available right now.";
    const isSetupError = message.includes("not configured");
    return NextResponse.json(
      { error: isSetupError ? message : "We couldn’t send your message. Please try again later." },
      { status: isSetupError ? 503 : 502 },
    );
  }
}
