import { createHash } from "node:crypto";

function normalizeText(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

export function createReviewDedupeHash(author: string, reviewDate: string, text: string) {
  const identity = [
    normalizeText(author),
    reviewDate.slice(0, 10),
    normalizeText(text),
  ].join("\u0000");
  return createHash("sha256").update(identity).digest("hex");
}
