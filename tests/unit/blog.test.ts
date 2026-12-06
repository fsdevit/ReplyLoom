import { describe, expect, it } from "vitest";
import { getBlogPost, getBlogPosts, getReadingTime, getTableOfContents } from "@/lib/blog";
import sitemap from "@/app/sitemap";

describe("blog publishing", () => {
  it("publishes ten complete articles with table-of-contents headings", async () => {
    const posts = getBlogPosts();
    expect(posts).toHaveLength(10);

    for (const summary of posts) {
      const post = await getBlogPost(summary.slug);
      expect(post).not.toBeNull();
      const content = post?.content ?? "";
      const wordCount = content.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
      expect(wordCount, summary.slug).toBeGreaterThanOrEqual(600);
      expect(getReadingTime(content)).toBeGreaterThan(0);
      expect(getTableOfContents(content).length, summary.slug).toBeGreaterThanOrEqual(5);
    }
  });

  it("includes tools, industries, Portuguese landing page, and articles in the sitemap", () => {
    const paths = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(paths).toContain("/tools/review-reply-generator");
    expect(paths).toContain("/tools/negative-review-response-templates");
    expect(paths).toContain("/for/restaurants");
    expect(paths).toContain("/pt");
    expect(paths).toContain("/features");
    expect(paths).toContain("/how-it-works");
    expect(paths).toContain("/industries");
    expect(paths).toContain("/resources");
    expect(paths).toContain("/tools/reply-checker");
    expect(paths).toContain("/blog/respond-to-negative-google-review");
    expect(paths).toContain("/blog/gym-review-response-guide");
  });
});
