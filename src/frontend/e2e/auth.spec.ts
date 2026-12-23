import { expect, newAccount, signUp, test } from "./support";

test("a visitor signs up, signs out and signs back in", async ({ page }) => {
  const account = newAccount();
  const accountMenu = page.getByRole("button", { name: `${account.displayName} @${account.username}: account menu` });

  await page.goto("/sign-up");
  await page.getByLabel("Name", { exact: true }).fill(account.displayName);
  await page.getByLabel("Username", { exact: true }).fill(account.username);
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/");
  await expect(accountMenu).toBeVisible();

  await accountMenu.click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  // The open menu hides the rest of the page from assistive tech, so wait
  // for the sign-out itself rather than for the menu button to go.
  await expect(page.getByText("Signed out. See you soon.")).toBeVisible();
  await expect(accountMenu).toBeHidden();

  await page.goto("/sign-in");
  await page.getByLabel("Email or username").fill(account.username);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL("/");
  await expect(accountMenu).toBeVisible();
});

test("a wrong password keeps the visitor on the sign-in page with a message", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email or username").fill(newAccount().username);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  // Next's route announcer is an alert too, so look for the one saying why.
  const problem = page.getByRole("alert").filter({ hasText: "Email, username or password is incorrect." });
  await expect(problem).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in/);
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

  await expect(page.getByRole("button", { name: /account menu/ })).toBeVisible();
  await expect(page).toHaveURL("/");
  expect(elsewhere).toEqual([]);
});
