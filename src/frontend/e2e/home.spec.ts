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
