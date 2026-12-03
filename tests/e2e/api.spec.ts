import { expect, test } from "@playwright/test";

test("public API validates demo and contact submissions", async ({ request }) => {
  const demo = await request.post("/api/demo/reply", {
    data: { review: "A nice visit", rating: 6, businessType: "restaurant" },
  });
  expect(demo.status()).toBe(400);

  const contact = await request.post("/api/contact", {
    data: { name: "A", email: "not-an-email", topic: "product", message: "Short" },
  });
  expect(contact.status()).toBe(400);
});

test("production response headers and discovery files are present", async ({ request }) => {
  const home = await request.get("/");
  expect(home.headers()["content-security-policy"]).toContain("default-src 'self'");
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  expect(home.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(home.headers()["permissions-policy"]).toContain("camera=()");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("/sitemap.xml");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("/blog/respond-to-negative-google-review");
  expect(await sitemap.text()).toContain("/tools/negative-review-response-templates");
});

test("all scheduled jobs reject requests without cron authorization and Google stays gated", async ({ request }) => {
  for (const job of ["urgent-alerts", "monthly-report", "google-updates", "unanswered-review-reminders"]) {
    const response = await request.get(`/api/cron/${job}`);
    expect([401, 503]).toContain(response.status());
  }

  const google = await request.get("/api/google/accounts?locationId=00000000-0000-4000-8000-000000000001");
  expect(google.status()).toBe(404);
});

test("Stripe checkout requires an authenticated account and webhooks reject missing signatures", async ({ request }) => {
  const checkout = await request.post("/api/stripe/checkout", {
    data: { plan: "pro", interval: "monthly", quantity: 1 },
  });
  expect([401, 503]).toContain(checkout.status());

  const webhook = await request.post("/api/stripe/webhook", { data: {} });
  expect([400, 503]).toContain(webhook.status());

  const location = await request.post("/api/locations", {
    data: { name: "Second location", address: "", googleReviewUrl: "" },
  });
  expect([401, 503]).toContain(location.status());
});
