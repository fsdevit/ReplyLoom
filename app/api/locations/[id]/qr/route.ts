import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { z } from "zod";
import { checkRateLimit, rateLimitKey } from "@/lib/ratelimit";
import { isGoogleReviewUrl } from "@/lib/reviews/google-review-url";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safePdfText(value: string) {
  return value.normalize("NFKD").replace(/[^\x20-\x7e]/gu, "").slice(0, 100);
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "This location link is not valid." }, { status: 400 });
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Log in to download this QR card." }, { status: 401 });
    const limit = await checkRateLimit(rateLimitKey(`location-qr:${user.id}`, user.id), { limit: 15, window: "1 h" });
    if (!limit.success) return NextResponse.json({ error: "You’ve downloaded several QR cards recently. Please wait and try again." }, { status: 429 });

    const { data: location, error: locationError } = await supabase
      .from("locations")
      .select("id, name, google_review_url, business_id")
      .eq("id", id)
      .maybeSingle();
    if (locationError) throw locationError;
    if (!location) return NextResponse.json({ error: "We couldn’t find this location in your workspace." }, { status: 404 });
    if (!isGoogleReviewUrl(location.google_review_url)) return NextResponse.json({ error: "Add a valid Google review link before downloading a QR card." }, { status: 409 });

    const { data: business, error: businessError } = await supabase.from("businesses").select("name").eq("id", location.business_id).maybeSingle();
    if (businessError) throw businessError;
    if (!business) return NextResponse.json({ error: "We couldn’t find this business in your workspace." }, { status: 404 });

    const qrPng = await QRCode.toBuffer(location.google_review_url, { width: 700, margin: 2, errorCorrectionLevel: "H" });
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([419.53, 595.28]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const businessName = safePdfText(business.name);
    const locationName = safePdfText(location.name);
    const titleWidth = bold.widthOfTextAtSize(businessName, 22);
    page.drawText(businessName, { x: Math.max(24, (419.53 - titleWidth) / 2), y: 520, size: 22, font: bold, color: rgb(0.12, 0.16, 0.22), maxWidth: 371 });
    const locationWidth = font.widthOfTextAtSize(locationName, 13);
    page.drawText(locationName, { x: Math.max(24, (419.53 - locationWidth) / 2), y: 493, size: 13, font, color: rgb(0.34, 0.4, 0.48), maxWidth: 371 });
    page.drawText("Thanks for visiting.", { x: 139, y: 454, size: 16, font: bold, color: rgb(0.12, 0.16, 0.22) });
    page.drawText("Scan to share a review.", { x: 137, y: 434, size: 13, font, color: rgb(0.34, 0.4, 0.48) });
    const image = await pdf.embedPng(qrPng);
    page.drawImage(image, { x: 89.5, y: 171, width: 240, height: 240 });
    page.drawText("Your feedback helps our local team.", { x: 112, y: 136, size: 11, font, color: rgb(0.34, 0.4, 0.48) });

    const bytes = await pdf.save();
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${location.id}-review-qr-a5.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "We couldn’t create this QR card. Check your connection and try again." }, { status: 500 });
  }
}
