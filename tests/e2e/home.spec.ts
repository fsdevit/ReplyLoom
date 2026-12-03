import { expect, test } from "@playwright/test";

test("home page stays usable across mobile, tablet, and desktop sizes in both themes", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Every review answered. In your voice." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Try it on a review" }).first()).toBeVisible();
  test.setTimeout(60_000);
  const themeToggle = page.getByRole("button", { name: /Change theme/ });
  for (const theme of ["light", "dark"] as const) {
    if (theme === "dark") {
      await themeToggle.click();
      await expect(themeToggle).toHaveAccessibleName("Light theme. Change theme");
      await expect(page.locator("html")).toHaveClass(/light/);
      await themeToggle.click();
      await expect(themeToggle).toHaveAccessibleName("Dark theme. Change theme");
      await expect(page.locator("html")).toHaveClass(/dark/);
    } else {
      await expect(page.locator("html")).not.toHaveClass(/dark/);
    }
    for (const width of [360, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasHorizontalOverflow, `${theme} layout at ${width}px`).toBe(false);
    }
  }
});

test("public pages have one page heading and legal disclosures", async ({ request }) => {
  test.setTimeout(120_000);
  for (const route of [
    "/",
    "/login",
    "/pricing",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
    "/cookies",
    "/refunds",
    "/for/restaurants",
    "/for/dental-clinics",
    "/for/salons",
    "/for/hotels",
    "/for/gyms",
  ]) {
    const response = await request.get(route, { timeout: 60_000 });
    expect(response.ok(), route).toBe(true);
    const html = await response.text();
    expect(html.match(/<h1(?:\s|>)/g) ?? [], route).toHaveLength(1);
    if (["/privacy", "/terms", "/cookies", "/refunds"].includes(route)) {
      expect(html).toContain("Draft: needs legal review before launch");
    }
  }
});
