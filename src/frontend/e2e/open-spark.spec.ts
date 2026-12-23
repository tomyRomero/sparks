import type { Page } from "@playwright/test";
import { expect, expectAbove, shareSpark, signUp, test } from "./support";

const words = "A spark to open over the feed.";

/** A new member shares a spark and opens it from the feed. */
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

test("a comment half written isn't lost by closing the spark", async ({ page }) => {
  const { post, spark } = await openFromHome(page);
  const field = spark.getByRole("textbox", { name: "Say something about it" });
  await field.fill("Half a thought");

  await spark.getByRole("button", { name: "Close" }).click();
  const question = page.getByRole("alertdialog", { name: "Discard what you wrote?" });
  await question.getByRole("button", { name: "Keep writing" }).click();
  await expect(field).toHaveValue("Half a thought");

  await field.press("Enter");
  await expect(spark.getByRole("listitem")).toContainText("Half a thought");
  await spark.getByRole("button", { name: "Close" }).click();
  await expect(spark).toBeHidden();
  await expect(post).toContainText("Half a thought");
});

test("a comment left by Back is there again", async ({ page }) => {
  const { post, pressed, spark } = await openFromHome(page);
  await spark.getByRole("textbox", { name: "Say something about it" }).fill("Half a thought");
  await page.goBack();
  await expect(spark).toBeHidden();
  await expect(post.getByRole("textbox", { name: "Say something about it" })).toHaveValue("Half a thought");
  await pressed.click();
  await expect(spark.getByRole("textbox", { name: "Say something about it" })).toHaveValue("Half a thought");
});

test("a reply and an edit open clear of the line pinned under them", async ({ page }) => {
  // A phone with its keyboard up.
  await page.setViewportSize({ width: 390, height: 360 });
  const { spark } = await openFromHome(page);
  const pinned = spark.getByRole("textbox", { name: "Say something about it" });
  await pinned.fill("Half a thought");
  await pinned.press("Enter");
  await spark.getByRole("button", { name: "Reply" }).click();

  const reply = spark.getByRole("textbox", { name: /^Reply to / });
  await expect(reply).toBeFocused();
  await expectAbove(reply, pinned);

  await reply.press("Escape");
  await spark.getByRole("button", { name: "Edit" }).click();
  await expectAbove(spark.getByRole("button", { name: "Save" }), pinned);
});

test("a double tap on a picture shows its heart to someone who wants less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signUp(page);
  const painted = await page.request.post("/api/v1/ai/images", { data: { prompt: "A lake at dawn" } });
  const { key } = await painted.json();
  await page.goto(`/p/${await shareSpark(page, "The lake, early.", "photography", key)}`);

  const picture = page.getByRole("button", { name: "View the whole picture" });
  await picture.dblclick();
  await expect(page.getByRole("button", { name: /^Like/, pressed: true }).first()).toBeVisible();
  await expect(picture.locator("svg")).toHaveCSS("animation-duration", "0.9s");
});

test("there's one line to write in at a time", async ({ page }) => {
  const { spark } = await openFromHome(page);
  const field = spark.getByRole("textbox", { name: "Say something about it" });
  await field.fill("First");
  await field.press("Enter");
  const reply = spark.getByRole("button", { name: "Reply" });
  await reply.click();
  await expect(spark.getByRole("textbox", { name: /^Reply to / })).toBeFocused();
  await expect(field).toBeHidden();

  await reply.click();
  await expect(field).toBeVisible();
});
