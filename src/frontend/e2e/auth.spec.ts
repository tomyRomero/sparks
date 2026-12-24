import { devices } from "@playwright/test";
import { expect, newAccount, signUp, test } from "./support";

test("a visitor signs up, signs out and signs back in", async ({ page }) => {
  const account = newAccount();
  const wall = page.getByRole("link", { name: `${account.displayName} Your wall` });

  await page.goto("/sign-up");
  await page.getByLabel("Name", { exact: true }).fill(account.displayName);
  await page.getByLabel("Username", { exact: true }).fill(account.username);
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/");
  await expect(wall).toBeVisible();

  await wall.click();
  await page.getByRole("link", { name: "Edit wall" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("Signed out. See you soon.")).toBeVisible();
  await expect(wall).toBeHidden();

  await page.goto("/sign-in");
  await page.getByLabel("Email or username").fill(account.username);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL("/");
  await expect(wall).toBeVisible();
});

test("a wrong password keeps the visitor on the sign-in page with a message", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email or username").fill(newAccount().username);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  const password = page.getByLabel("Password", { exact: true });
  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription("Those two don’t match. Check them both.");
  await expect(password).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/sign-in/);

  await password.fill("another-try");
  await expect(page.getByText("Those two don’t match.")).toBeHidden();
});

test("a crafted sign-in link can't send the member to another site", async ({ page }) => {
  const elsewhere: string[] = [];
  await page.route(/^https?:\/\/evil\.example/, (route) => {
    elsewhere.push(route.request().url());
    return route.abort();
  });
  const account = await signUp(page);
  await page.context().clearCookies();

  // The browser drops the tab, which leaves "//evil.example".
  await page.goto("/sign-in?next=/%09/evil.example");
  await page.getByLabel("Email or username").fill(account.username);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("link", { name: /Your wall$/ })).toBeVisible();
  await expect(page).toHaveURL("/");
  expect(elsewhere).toEqual([]);
});

test("a member signs a device out, changes their password and deletes their account", async ({ page, otherPage }) => {
  const { username, password } = await signUp(page);
  await otherPage.request.post("/api/v1/auth/login", {
    headers: { "User-Agent": devices["iPhone 15"].userAgent },
    data: { identifier: username, password },
  });
  await page.goto("/settings/account");
  const rows = page.getByRole("region", { name: "Where you’re signed in" }).getByRole("listitem");
  const phone = rows.filter({ hasText: "Safari on iPhone" });
  await expect(rows.filter({ hasText: "This device" })).toContainText("Chrome on Windows");
  await phone.getByRole("button", { name: "Sign out" }).click();
  await expect(phone).toBeHidden();

  const newPassword = `${password}-new`;
  const current = page.getByLabel("Current password");
  await current.fill("not-the-password");
  await page.getByLabel("New password").fill(newPassword);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(current).toHaveAccessibleDescription("That’s not your current password.");
  await current.fill(password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();

  await page.getByRole("button", { name: "Delete account" }).click();
  const question = page.getByRole("alertdialog", { name: "Delete your account?" });
  await question.getByLabel("Your password").fill(newPassword);
  await question.getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByText("Your account is deleted.")).toBeVisible();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
});
