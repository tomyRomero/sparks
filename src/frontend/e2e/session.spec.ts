import { expect, newAccount, shareSpark, signUp, test } from "./support";

const signedOut = "You’ve been signed out";

test("a member whose session ended is told once, with the way back in", async ({ page }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to like too late.");
  const from = `/p/${spark}?from=feed`;
  // Once the page has settled, the like is the first request to find out.
  await page.goto(from, { waitUntil: "networkidle" });
  await page.context().clearCookies();
  await page.getByRole("button", { name: /^Like/ }).click();
  await expect(page.getByText(signedOut)).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();

  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(`/sign-in?next=${encodeURIComponent(from)}`);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByText(signedOut)).toHaveCount(0);
});

test("an unsent comment stays when the session has ended", async ({ page }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to answer too late.");
  await page.goto(`/p/${spark}`);
  const box = page.getByRole("textbox", { name: "Say something about it" });
  await box.fill("Half an hour of thought");
  await page.context().clearCookies();

  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Copy what you wrote, then sign in again.")).toBeVisible();
  await expect(box).toHaveValue("Half an hour of thought");
});

test("a message sent as the session ends is kept, and goes after signing in again", async ({ page, otherPage }) => {
  const sender = await signUp(page);
  const recipient = await signUp(otherPage);
  await page.goto(`/u/${recipient.username}`);
  await page.getByRole("button", { name: "Message", exact: true }).click();
  await page.getByRole("textbox", { name: `Message ${recipient.displayName}` }).fill("Half an hour of thought");
  await page.context().clearCookies();

  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Not sent.")).toBeVisible();
  await expect(page.getByText("What you wrote is kept.")).toBeVisible();
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabel("Email or username").fill(sender.username);
  await page.getByLabel("Password", { exact: true }).fill(sender.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("list", { name: "You" })).toContainText("Half an hour of thought");
  await expect(page.getByText("Not sent.")).toHaveCount(0);
});

test("the next member in the same tab sees nothing of the last one", async ({ page, otherPage }) => {
  const next = await signUp(otherPage);
  await signUp(page);
  const spark = await shareSpark(page, "A spark two members open.");
  await page.request.put(`/api/v1/posts/${spark}/like`);
  await page.goto("/search");
  const field = page.getByRole("searchbox", { name: "Search sparks and people" });
  await field.fill("lighthouse");
  await field.press("Enter");
  await page.getByRole("button", { name: "Clear the search" }).click();
  await expect(page.getByRole("button", { name: "lighthouse", exact: true })).toBeVisible();

  await page.goto(`/p/${spark}`);
  await expect(page.getByRole("button", { name: /^Like, /, pressed: true })).toBeVisible();
  const box = page.getByRole("textbox", { name: "Say something about it" });
  await box.fill("Half an hour of thought");
  await page.context().clearCookies();
  // Without a page load, which would forget the words by itself.
  await page.getByRole("link", { name: "Messages" }).first().click();
  await page.getByLabel("Email or username").fill(next.username);
  await page.getByLabel("Password", { exact: true }).fill(next.password);
  await page.getByRole("main").getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/messages");

  await page.goBack();
  await expect(page.getByRole("button", { name: /^Like, /, pressed: false })).toBeVisible();
  await expect(box).toHaveValue("");
  await page.getByRole("link", { name: "Search" }).first().click();
  await expect(page.getByRole("heading", { name: "Browse a kind" })).toBeVisible();
  await expect(page.getByText("lighthouse")).toHaveCount(0);
});

test("a signed-in member can still use a reset link, and skips the sign-in page", async ({ page }) => {
  await signUp(page);
  await page.goto("/reset-password?token=from-the-email");
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();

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
