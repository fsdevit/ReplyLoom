export function isGoogleReviewUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (
      url.hostname === "g.page" ||
      url.hostname === "goo.gl" ||
      url.hostname === "google.com" ||
      url.hostname.endsWith(".google.com") ||
      url.hostname === "maps.app.goo.gl"
    );
  } catch {
    return false;
  }
}
