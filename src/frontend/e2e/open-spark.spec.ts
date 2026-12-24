import type { Page } from "@playwright/test";
import { expect, shareSpark, signUp, test } from "./support";

const words = "A spark to open over the feed.";

async function openFromHome(page: Page, address = "/") {
  const { displayName } = await signUp(page);
  const id = await shareSpark(page, words);
  await page.goto(address);
  const name = `Note by ${displayName}`;
  const post = page.getByRole("article", { name });
  const pressed = post.getByRole("link", { name: "comments" });
  await pressed.click();
  const spark = page.getByRole("dialog", { name });
  await expect(spark).toContainText(words);
  return { id, post, pressed, spark };
}

test("a spark opens over the feed, which keeps its place", async ({ page }) => {
  const { id, pressed, spark } = await openFromHome(page, "/?kind=regular");
  await expect(page).toHaveURL(new RegExp(`/p/${id}#comments$`));
  await expect(page).toHaveTitle(/^Note by /);

  await page.goBack();
  await expect(spark).toBeHidden();
  await expect(page).toHaveURL(/\/\?kind=regular$/);
  await expect(pressed).toBeFocused();

  await page.goForward();
  await expect(spark).toContainText(words);
  await page.keyboard.press("Escape");
  await expect(spark).toBeHidden();
  await expect(page).toHaveURL(/\/\?kind=regular$/);
});

test("an open spark's address is a page of its own", async ({ page }) => {
  const { post, spark } = await openFromHome(page);

  await page.reload();
  await expect(spark).toBeHidden();
  await expect(post).toContainText(words);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("group", { name: "What the feed shows" })).toBeVisible();
});

test("a reply or an edit opens in view, and hides the comment field", async ({ page }) => {
  // A phone with its keyboard up.
  await page.setViewportSize({ width: 390, height: 360 });
  const { spark } = await openFromHome(page);
  const pinned = spark.getByRole("textbox", { name: "Say something about it" });
  await pinned.fill("Half a thought");
  await pinned.press("Enter");
  const answer = spark.getByRole("button", { name: "Reply" });
  await answer.click();

  const reply = spark.getByRole("textbox", { name: /^Reply to / });
  await expect(reply).toBeFocused();
  await expect(reply).toBeInViewport({ ratio: 1 });
  await expect(pinned).toBeHidden();
  await answer.click();
  await expect(reply).toBeHidden();
  await expect(pinned).toBeVisible();

  await spark.getByRole("button", { name: "Edit" }).click();
  await expect(spark.getByRole("button", { name: "Save" })).toBeInViewport({ ratio: 1 });
  await expect(pinned).toBeHidden();
});
