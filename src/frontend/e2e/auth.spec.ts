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

  // The tab in the path is dropped when the address is parsed, which leaves "//evil.example".
  await page.goto("/sign-in?next=/%09/evil.example");
  await page.getByLabel("Email or username").fill(account.username);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("link", { name: /Your wall$/ })).toBeVisible();
  await expect(page).toHaveURL("/");
  expect(elsewhere).toEqual([]);
});

test("what's wrong with a form goes under its title, which stays where it was", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.goto("/sign-up");
  const title = page.getByRole("heading", { name: "Create an account" });
  const before = await title.boundingBox();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveAttribute("aria-invalid", "true");
  expect(await title.boundingBox()).toEqual(before);
  await page.goto("/sign-in?reset=1");
  expect((await page.getByRole("heading", { name: "Sign in" }).boundingBox())!.y).toBe(before!.y);
});
