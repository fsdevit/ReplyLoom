import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    axe?: {
      run: (context: Document, options: { runOnly: { type: "tag"; values: string[] } }) => Promise<{
        violations: { id: string; impact: string | null; help: string }[];
      }>;
    };
  }
}

const publicRoutes = [
  "/",
  "/about",
  "/features",
  "/how-it-works",
  "/industries",
  "/pt",
  "/pricing",
  "/faq",
  "/contact",
  "/privacy",
  "/terms",
  "/cookies",
  "/refunds",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify",
  "/tools/review-reply-generator",
  "/tools/negative-review-response-templates",
  "/for/restaurants",
  "/for/dental-clinics",
  "/for/salons",
  "/for/hotels",
  "/for/gyms",
  "/blog",
  "/blog/respond-to-negative-google-review",
  "/blog/review-replies-local-seo",
  "/blog/restaurant-review-response-templates",
  "/blog/respond-to-positive-google-reviews",
  "/blog/respond-to-three-star-google-reviews",
  "/blog/reply-to-reviews-in-another-language",
  "/blog/respond-to-patient-reviews-privately",
  "/blog/hotel-review-response-guide",
  "/blog/salon-review-response-guide",
  "/blog/gym-review-response-guide",
];

test("public content routes render one heading with the expected structured data", async ({ request }) => {
  test.setTimeout(120_000);
  for (const route of publicRoutes) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(200);
    const html = await response.text();
    expect(html.match(/<h1(?:\s|>)/g) ?? [], route).toHaveLength(1);
    expect(html, route).toContain('aria-label="Main navigation"');
    expect(html, route).toContain("<footer");
  }

  const industry = await request.get("/for/restaurants");
  expect(await industry.text()).toContain('"@type":"FAQPage"');
  for (const slug of [
    "respond-to-negative-google-review",
    "review-replies-local-seo",
    "restaurant-review-response-templates",
    "respond-to-positive-google-reviews",
    "respond-to-three-star-google-reviews",
    "reply-to-reviews-in-another-language",
    "respond-to-patient-reviews-privately",
    "hotel-review-response-guide",
    "salon-review-response-guide",
    "gym-review-response-guide",
  ]) {
    const response = await request.get(`/blog/${slug}`);
    expect(await response.text()).toContain('"@type":"Article"');
  }
});

test("brand metadata and install manifest use ReplyMosaic", async ({ request }) => {
  const home = await request.get("/");
  const html = await home.text();
  expect(html).toContain("<title>ReplyMosaic: AI Replies for Google Reviews</title>");
  expect(html).not.toContain("ReplyLoom");

  const manifestResponse = await request.get("/manifest.webmanifest");
  const manifest = await manifestResponse.json() as { name?: string; short_name?: string };
  expect(manifest.name).toBe("ReplyMosaic");
  expect(manifest.short_name).toBe("ReplyMosaic");
});

test("blog listing links to ten articles", async ({ page }) => {
  await page.goto("/blog");
  const slugs = await page.locator('main a[href^="/blog/"]').evaluateAll((anchors) => [
    ...new Set(anchors.map((anchor) => new URL((anchor as HTMLAnchorElement).href).pathname)),
  ]);
  expect(slugs).toHaveLength(10);
});

test("the not-found page keeps the shared header and footer", async ({ request }) => {
  const response = await request.get("/page-that-does-not-exist");
  expect(response.status()).toBe(404);
  const html = await response.text();
  expect(html).toContain('aria-label="Main navigation"');
  expect(html).toContain("<footer");
});

test("English and Portuguese landing pages advertise their language alternatives", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveAttribute("href", /\/pt$/);
  await page.goto("/pt");
  await expect(page.locator('link[rel="alternate"][hreflang="en-US"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
});

test("the response template library offers twelve copyable starting points", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => undefined },
    });
  });
  await page.goto("/tools/negative-review-response-templates");
  await expect(page.locator('button[aria-label^="Copy template: "]')).toHaveCount(12);
  await page.locator('button[aria-label^="Copy template: "]').first().click();
  await expect(page.getByText("Copied", { exact: true }).first()).toBeVisible();
});

test("public pages have no horizontal overflow at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const route of ["/pt", "/tools/review-reply-generator", "/tools/negative-review-response-templates", "/for/restaurants", "/blog", "/blog/respond-to-negative-google-review"]) {
    await page.goto(route);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, route).toBe(false);
  }
});

test("industry page fits four viewport sizes in light and dark themes", async ({ page }) => {
  await page.goto("/for/restaurants");
  const themeToggle = page.getByRole("button", { name: /Change theme/ });
  for (const [theme, expectedClass] of [["light", /light/], ["dark", /dark/]] as const) {
    if (theme === "light") {
      await themeToggle.click();
      await expect(page.locator("html")).toHaveClass(expectedClass);
    } else {
      await themeToggle.click();
      await expect(page.locator("html")).toHaveClass(expectedClass);
    }
    for (const width of [360, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(overflow, `${theme} industry page at ${width}px`).toBe(false);
    }
  }
});

test("public content pages do not emit browser console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of ["/", "/pt", "/tools/review-reply-generator", "/tools/negative-review-response-templates", "/for/restaurants", "/blog", "/blog/respond-to-negative-google-review"]) {
    await page.goto(route);
  }
  expect(errors).toEqual([]);
});

test("public page links do not point to missing internal routes", async ({ page, request, baseURL }) => {
  const links = new Set<string>();
  for (const route of ["/", "/tools/negative-review-response-templates", "/for/restaurants", "/blog/respond-to-negative-google-review"]) {
    await page.goto(route);
    const hrefs = await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => (anchor as HTMLAnchorElement).href));
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin === baseURL && url.pathname !== "/") links.add(`${url.pathname}${url.search}`);
    }
  }

  for (const link of links) {
    const response = await request.get(link);
    expect(response.status(), link).toBeLessThan(400);
  }
});

test("home, industry, templates, and article pages have no serious WCAG axe violations", async ({ page }) => {
  const axeSource = readFileSync(resolve(process.cwd(), "node_modules/axe-core/axe.min.js"), "utf8");
  for (const route of ["/", "/for/restaurants", "/tools/negative-review-response-templates", "/blog/respond-to-negative-google-review"]) {
    await page.goto(route);
    await page.addScriptTag({ content: axeSource });
    const issues = await page.evaluate(async () => {
      const runtime = window.axe;
      if (!runtime) throw new Error("axe-core did not load in the page.");
      const results = await runtime.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
      return results.violations
        .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
        .map(({ id, impact, help }) => ({ id, impact, help }));
    });
    expect(issues, route).toEqual([]);
  }
});
