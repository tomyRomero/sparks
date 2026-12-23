import { expect, shareSpark, signUp, test } from "./support";

test("a visitor tries the demo with one press", async ({ page }) => {
  const { available } = await (await page.request.get("/api/v1/auth/demo")).json();
  test.skip(!available, "This API has no demo (Demo__SignIn).");

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Share an idea before it’s finished." })).toBeVisible();
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("link", { name: "What’s the idea, Nova?" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Messages/ })).toBeVisible();
});

test("pressing for the demo counts before the page has woken up", async ({ page }) => {
  const { available } = await (await page.request.get("/api/v1/auth/demo")).json();
  test.skip(!available, "This API has no demo (Demo__SignIn).");

  let wake = () => {};
  const awake = new Promise<void>((resolve) => (wake = resolve));
  await page.route("**/_next/static/**/*.js", async (route) => {
    await awake;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  // Until its styles are in, the phone's button shows too.
  const demo = page.getByRole("button", { name: "Try the demo" });
  await expect(demo).toHaveCount(1);
  await demo.click();
  wake();
  await expect(page.getByRole("link", { name: "What’s the idea, Nova?" })).toBeVisible();
});

test("a like and a comment arrive under a spark while it's on screen", async ({ page, otherPage }) => {
  const { displayName } = await signUp(page);
  const visitor = await signUp(otherPage);
  const spark = await shareSpark(page, "A spark to watch.");
  await page.goto("/");
  const card = page.getByRole("article", { name: `Note by ${displayName}` });
  await expect(card.getByText("No comments yet")).toBeVisible();
  // The first page is watched once the live connection is up.
  await page.waitForLoadState("networkidle");

  await otherPage.request.put(`/api/v1/posts/${spark}/like`);
  await expect(card.getByRole("button", { name: /^Like/ })).toContainText("1");
  await otherPage.request.post(`/api/v1/posts/${spark}/comments`, { data: { body: "Watching it with you." } });
  await expect(card.getByText("Watching it with you.")).toBeVisible();
  await expect(card.getByText(visitor.displayName).first()).toBeVisible();
});

test("an address with nothing at it says so, with a way home", async ({ page }) => {
  const response = await page.goto("/nowhere/at/all");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Nothing here." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL("/");
});

test("home says there's no network, until there is", async ({ page, context }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const strip = page.getByText("You’re offline.").locator("visible=true");
  await context.setOffline(true);
  await expect(strip).toHaveCount(1);
  await context.setOffline(false);
  await expect(strip).toHaveCount(0);
});
