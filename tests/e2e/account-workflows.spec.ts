import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const signupEmail = process.env.E2E_SIGNUP_EMAIL;
const signupPassword = process.env.E2E_SIGNUP_PASSWORD;
const workflowEmail = process.env.E2E_WORKFLOW_EMAIL;
const workflowPassword = process.env.E2E_WORKFLOW_PASSWORD;

async function logIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/);
}

test("signup submits a registration and shows the verification handoff", async ({ page }) => {
  test.skip(!signupEmail || !signupPassword, "Set E2E_SIGNUP_EMAIL and E2E_SIGNUP_PASSWORD for a dedicated signup inbox.");
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("ReplyMosaic Test Owner");
  await page.getByLabel("Email address").fill(signupEmail!);
  await page.getByLabel("Password", { exact: true }).fill(signupPassword!);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/(?:verify|dashboard|onboarding)/);
  if (new URL(page.url()).pathname === "/verify") {
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  } else {
    await expect(page.getByRole("heading", { name: /Review inbox|Set up your business|Welcome/i })).toBeVisible();
  }
});

test("fresh account completes onboarding, imports paste and CSV reviews, edits a reply, and opens insights", async ({ page, request }) => {
  test.skip(
    process.env.E2E_RUN_FULL_WORKFLOW !== "true" || !workflowEmail || !workflowPassword,
    "Set E2E_RUN_FULL_WORKFLOW=true and use a fresh, confirmed Supabase test account. Configure the AI provider to test reply generation.",
  );
  test.setTimeout(180_000);
  await logIn(page, workflowEmail!, workflowPassword!);
  await page.goto("/onboarding");

  if (await page.getByRole("heading", { name: "Set up your business" }).isVisible()) {
    if (await page.getByText("Step 1 of 4").isVisible()) {
      await page.getByLabel("Business name").fill(`E2E Cafe ${randomUUID().slice(0, 8)}`);
      await page.getByLabel("Business type").selectOption("restaurant");
      await page.getByLabel("City").fill("Test City");
      await page.getByRole("button", { name: "Save and continue" }).click();
    }
    if (await page.getByText("Step 2 of 4").isVisible()) {
      await page.getByLabel("Location name").fill("E2E Main Street");
      await page.getByLabel("Address").fill("100 Test Street");
      await page.getByRole("button", { name: "Save and continue" }).click();
    }
    if (await page.getByText("Step 3 of 4").isVisible()) {
      await page.getByLabel("Tone").selectOption("warm");
      await page.getByLabel("Do (one rule per line)").fill("Thank the reviewer for a specific detail");
      await page.getByLabel("Don’t (one rule per line)").fill("Never promise a refund");
      await page.getByRole("button", { name: "Save and continue" }).click();
    }
    if (await page.getByText("Step 4 of 4").isVisible()) {
      await page.getByRole("button", { name: "Add reviews now" }).click();
    }
  }
  await expect(page).toHaveURL(/\/inbox/);

  const suffix = randomUUID().slice(0, 8);
  const positiveAuthor = `E2E Positive ${suffix}`;
  const urgentAuthor = `E2E Urgent ${suffix}`;
  const starsOnlyAuthor = `E2E Rating Only ${suffix}`;
  await page.getByRole("button", { name: "Paste reviews" }).click();
  await page.getByLabel("Review blocks").fill(
    `Author: ${positiveAuthor}\nRating: 5 stars\nText: The soup was excellent and the team was welcoming.\n\nAuthor: ${urgentAuthor}\nRating: 1 star\nText: I got food poisoning after eating and felt sick.\n\nAuthor: ${starsOnlyAuthor}\nRating: 4 stars`,
  );
  await page.getByRole("button", { name: "Review pasted entries" }).click();
  await expect(page.getByText("3 reviews ready to import")).toBeVisible();
  await page.getByRole("button", { name: "Import 3 reviews" }).click();
  await expect(page.getByRole("status").filter({ hasText: "3 reviews added" })).toBeVisible();

  await page.getByRole("button", { name: "CSV upload" }).click();
  await page.locator("#review-csv").setInputFiles({
    name: "replymosaic-e2e.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(`Author,Rating,Review,Review date\nE2E CSV ${suffix},3,"The room was clean but service was slow.",2026-12-01\n`),
  });
  await expect(page.getByText("Showing the first 1 of 1 rows.")).toBeVisible();
  await page.getByRole("button", { name: "Import 1 reviews" }).click();
  await expect(page.getByRole("status").filter({ hasText: "1 review added" })).toBeVisible();

  await page.getByRole("button", { name: /Flagged/ }).click();
  await expect(page.getByText(urgentAuthor)).toBeVisible();
  await page.getByRole("button", { name: /Needs reply/ }).click();
  await page.locator('a[href^="/inbox/"]').filter({ hasText: positiveAuthor }).click();
  await page.getByRole("button", { name: "Generate replies" }).click();
  await expect(page.getByRole("tab", { name: "Option 1" })).toBeVisible({ timeout: 60_000 });
  const editedReply = `Thank you for sharing your visit, ${suffix}.`;
  await page.getByLabel("Edit your reply").fill(editedReply);
  await page.getByRole("button", { name: "Check this reply" }).click();
  await expect(page.getByText("Reply length — looks okay")).toBeVisible();
  await expect(page.getByText("No obvious email address or phone number was detected. Check for other private details yourself.")).toBeVisible();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status", { name: "Draft saved." })).toBeVisible();
  await page.getByRole("button", { name: "Mark as posted" }).click();
  await expect(page).toHaveURL(/\/inbox$/);

  await page.goto("/insights");
  await expect(page.getByRole("heading", { name: "Insights" })).toBeVisible();

  if (process.env.E2E_RUN_URGENT_ALERTS === "true" && process.env.CRON_SECRET) {
    const alertRun = await request.get("/api/cron/urgent-alerts", {
      headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
    });
    expect(alertRun.ok()).toBe(true);
    expect(await alertRun.json()).toMatchObject({ sent: expect.any(Number) });
  }
});

test("paid checkout opens Stripe test mode for an authenticated account", async ({ page }) => {
  test.skip(
    process.env.E2E_RUN_STRIPE_CHECKOUT !== "true" || !workflowEmail || !workflowPassword,
    "Set E2E_RUN_STRIPE_CHECKOUT=true and configure dedicated Stripe test-mode credentials.",
  );
  await logIn(page, workflowEmail!, workflowPassword!);
  await page.goto("/pricing");
  await page.getByRole("button", { name: "Choose Pro" }).click();
  await expect(page).toHaveURL(/checkout\.stripe\.com/, { timeout: 30_000 });
});

test("account deletion requires confirmation and removes a dedicated test account", async ({ page }) => {
  const deleteEmail = process.env.E2E_DELETE_TEST_EMAIL;
  const deletePassword = process.env.E2E_DELETE_TEST_PASSWORD;
  test.skip(
    process.env.E2E_ALLOW_ACCOUNT_DELETE !== "true" || !deleteEmail || !deletePassword,
    "Set E2E_ALLOW_ACCOUNT_DELETE=true only for a dedicated disposable account.",
  );
  await logIn(page, deleteEmail!, deletePassword!);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete account", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Delete your ReplyMosaic account?" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Delete my account" })).toBeDisabled();
  await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
  await dialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("/");
});
