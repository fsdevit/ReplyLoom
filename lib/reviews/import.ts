export type ParsedReviewBlock = {
  author: string;
  rating: number | null;
  reviewDate: string;
  text: string;
};

function readRating(value: string) {
  const stars = value.match(/[★⭐]/g);
  if (stars?.length) return Math.min(5, stars.length);
  const match = value.match(/\b([1-5])\s*(?:\/\s*5|stars?\b|star\b)?/i);
  return match ? Number(match[1]) : null;
}

function readDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const dateOnly = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    const date = new Date(`${trimmed}T00:00:00.000Z`);
    return Number.isNaN(date.valueOf()) ? "" : trimmed;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.valueOf()) ? "" : parsed.toISOString().slice(0, 10);
}

export function parsePastedReviews(input: string): ParsedReviewBlock[] {
  return input
    .split(/\r?\n[ \t]*\r?\n+/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split(/\r?\n/);
      let author = "";
      let rating: number | null = null;
      let reviewDate = "";
      let textStarted = false;
      const textLines: string[] = [];

      for (const [index, rawLine] of lines.entries()) {
        const line = rawLine.trim();
        const authorMatch = line.match(/^(?:author|reviewer|name)\s*:\s*(.*)$/i);
        const ratingMatch = line.match(/^(?:rating|stars?)\s*:\s*(.*)$/i);
        const dateMatch = line.match(/^(?:date|review date)\s*:\s*(.*)$/i);
        const textMatch = line.match(/^text\s*:\s*(.*)$/i);

        if (authorMatch) {
          author = authorMatch[1].trim();
          continue;
        }
        if (ratingMatch) {
          rating = readRating(ratingMatch[1]);
          continue;
        }
        if (dateMatch) {
          reviewDate = readDate(dateMatch[1]);
          continue;
        }
        if (textMatch) {
          textStarted = true;
          if (textMatch[1]) textLines.push(textMatch[1]);
          continue;
        }

        if (index === 0 && !author && rating === null) {
          const header = line.match(/^(.+?)\s+(?:\||\s[-–—]\s)\s*([1-5](?:\s*\/\s*5|\s*stars?)?)\s*(?:\||\s[-–—]\s)\s*(.*)$/i);
          if (header) {
            author = header[1].trim();
            rating = readRating(header[2]);
            if (header[3]) textLines.push(header[3]);
            textStarted = true;
            continue;
          }
          const inlineStars = line.match(/^(.+?)\s+(?:\||\s[-–—]\s)\s*([★⭐]{1,5})\s*(?:\||\s[-–—]\s)\s*(.*)$/);
          if (inlineStars) {
            author = inlineStars[1].trim();
            rating = readRating(inlineStars[2]);
            if (inlineStars[3]) textLines.push(inlineStars[3]);
            textStarted = true;
            continue;
          }
        }

        if (!textStarted && rating === null) {
          const inlineRating = line.match(/^(.*?)(?:\s*\((\d)\s*\/\s*5\))$/i);
          if (inlineRating && Number(inlineRating[2]) >= 1 && Number(inlineRating[2]) <= 5) {
            rating = Number(inlineRating[2]);
            if (inlineRating[1].trim()) textLines.push(inlineRating[1].trim());
            continue;
          }
        }

        const starRating = readRating(line);
        if (rating === null && starRating !== null && /[★⭐]|\b(?:rating|stars?)\b/i.test(line)) {
          rating = starRating;
          continue;
        }
        textLines.push(rawLine);
      }

      return {
        author,
        rating,
        reviewDate,
        text: textLines.join("\n").trim(),
      };
    });
}

export function parseRatingValue(value: string) {
  return readRating(value);
}

export function normalizeImportedDate(value: string) {
  return readDate(value);
}
