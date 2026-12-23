import { expect, newAccount, signUp, test } from "./support";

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
