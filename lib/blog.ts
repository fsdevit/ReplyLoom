import { readFile } from "node:fs/promises";
import path from "node:path";

export type BlogPostSummary = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  author: string;
  category: string;
};

const posts: BlogPostSummary[] = [
  {
    slug: "respond-to-negative-google-review",
    title: "How to respond to a negative Google review (with examples)",
    description: "A practical, privacy-conscious process for answering critical reviews with care, clear boundaries, and examples you can adapt.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Review response guide",
  },
  {
    slug: "review-replies-local-seo",
    title: "How review replies affect local SEO",
    description: "What business owners can responsibly expect from review responses, and how to connect reply work to a useful local-search routine.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Local search",
  },
  {
    slug: "restaurant-review-response-templates",
    title: "Review response templates for restaurants",
    description: "Adaptable examples for restaurant reviews about meals, service, waits, atmosphere, and sensitive complaints.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Templates",
  },
  {
    slug: "respond-to-positive-google-reviews",
    title: "How to respond to positive Google reviews",
    description: "Write warm, specific thank-yous that recognize what a customer shared without sounding copied or making unsupported promises.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Review response guide",
  },
  {
    slug: "respond-to-three-star-google-reviews",
    title: "How to respond to three-star Google reviews",
    description: "A measured approach to mixed feedback: thank the reviewer, recognize both positives and concerns, and avoid arguing in public.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Review response guide",
  },
  {
    slug: "reply-to-reviews-in-another-language",
    title: "How to reply to reviews in another language",
    description: "Keep translated replies clear, respectful, and faithful to what the reviewer said, with a human check for important details.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Writing guide",
  },
  {
    slug: "respond-to-patient-reviews-privately",
    title: "How to respond to patient reviews with care",
    description: "Practical guidance for clinics that want to acknowledge feedback without exposing or confirming private care details.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Privacy and care",
  },
  {
    slug: "hotel-review-response-guide",
    title: "A practical guide to responding to hotel reviews",
    description: "Respond to comments about stays, service, and facilities without repeating guest booking or room details.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Industry guide",
  },
  {
    slug: "salon-review-response-guide",
    title: "How salons can respond to online reviews",
    description: "A calm, personal approach to feedback about consultations, appointment timing, and service results.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Industry guide",
  },
  {
    slug: "gym-review-response-guide",
    title: "How gyms can respond to member reviews",
    description: "Reply thoughtfully to feedback about classes, equipment, facilities, and the member experience while protecting privacy.",
    publishedAt: "2026-12-03",
    author: "ReplyMosaic Editorial Team",
    category: "Industry guide",
  },
];

const contentDirectory = path.join(process.cwd(), "content", "blog");

export function getBlogPosts() {
  return posts;
}

export async function getBlogPost(slug: string) {
  const post = posts.find((item) => item.slug === slug);
  if (!post) return null;
  const content = await readFile(path.join(contentDirectory, `${post.slug}.mdx`), "utf8");
  return { ...post, content };
}

export function getReadingTime(content: string) {
  const words = content.trim().split(/\s+/u).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function getTableOfContents(content: string) {
  return content
    .split(/\r?\n/u)
    .flatMap((line) => {
      const match = /^(##|###)\s+(.+?)\s*#*\s*$/u.exec(line);
      if (!match) return [];
      const title = match[2].replace(/\*\*/gu, "").replace(/`/gu, "").trim();
      return [{ title, level: match[1].length, id: slugifyHeading(title) }];
    });
}

export function slugifyHeading(title: string) {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/gu, "-");
}
