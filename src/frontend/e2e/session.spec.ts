import type { Page } from "@playwright/test";
import { expect, newAccount, shareSpark, signUp, test } from "./support";

const signedOut = "You've been signed out";

/** A member on their own spark whose session is gone, and who only finds out by liking it. */
async function likeTooLate(page: Page) {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to like too late.");
  // Settled first, so nothing in the background finds out before the like does.
  await page.goto(`/p/${spark}?from=feed`, { waitUntil: "networkidle" });
  await page.context().clearCookies();
  await page.getByRole("button", { name: /^Like/ }).click();
  await expect(page.getByText(signedOut)).toHaveCount(1);
  return `/p/${spark}?from=feed`;
}

test("a member whose session ended is told once, with the way back in", async ({ page }) => {
  const from = await likeTooLate(page);
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();

  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(`/sign-in?next=${encodeURIComponent(from)}`);
});

test("the sign-in page doesn't tell them again", async ({ page }) => {
  await likeTooLate(page);
  await page.getByRole("link", { name: "Sign in" }).first().click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByText(signedOut)).toHaveCount(0);
});

test("an unsent comment stays when the session has ended", async ({ page }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to answer too late.");
  await page.goto(`/p/${spark}`);
  const box = page.getByRole("textbox", { name: "Write a comment" });
  await box.fill("Half an hour of thought");
  await page.context().clearCookies();

  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(page.getByText("Copy what you wrote, then sign in again.")).toBeVisible();
  await expect(box).toHaveValue("Half an hour of thought");
});

test("a signed-in member can still use a reset link, and skips the sign-in page", async ({ page }) => {
  await signUp(page);
  await page.goto("/reset-password?token=from-the-email");
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();

  await page.goto("/sign-in?next=/search?q=tide");
  await expect(page).toHaveURL("/search?q=tide");
});

test("a guest who joins comes back to the page they were on", async ({ page }) => {
  await page.goto("/search?q=tide&kind=haiku");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Sign in" }).first().click();
  await page.getByRole("link", { name: "Create an account" }).click();

  const account = newAccount();
  await page.getByLabel("Name", { exact: true }).fill(account.displayName);
  await page.getByLabel("Username").fill(account.username);
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/search?q=tide&kind=haiku");
});
