import { expect, shareSpark, signUp, test } from "./support";

test("the keyboard goes back to where it was after a dialog", async ({ page }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to open windows from.");
  await page.goto(`/p/${spark}`);

  const share = page.getByRole("button", { name: "Share" });
  await share.press("Enter");
  await expect(page.getByRole("dialog", { name: "Share this spark" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(share).toBeFocused();

  const options = page.getByRole("button", { name: "Spark options" });
  await options.press("Enter");
  await page.getByRole("menuitem", { name: "Delete" }).press("Enter");
  await expect(page.getByRole("alertdialog", { name: "Delete this spark?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(options).toBeFocused();
});

test("Escape asks before it throws away a reply", async ({ page }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to answer.");
  await page.request.post(`/api/v1/posts/${spark}/comments`, { data: { body: "First." } });
  await page.goto(`/p/${spark}`);

  const reply = page.getByRole("button", { name: "Reply" });
  await reply.press("Enter");
  const box = page.getByRole("textbox", { name: /^Reply to/ });
  await expect(box).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(reply).toBeFocused();

  await reply.press("Enter");
  await box.fill("Half a thought");
  await page.keyboard.press("Escape");
  const question = page.getByRole("alertdialog", { name: "Discard what you wrote?" });
  await question.getByRole("button", { name: "Keep writing" }).click();
  await expect(box).toHaveValue("Half a thought");
  await expect(box).toBeFocused();

  await page.keyboard.press("Escape");
  await question.getByRole("button", { name: "Discard" }).click();
  await expect(box).toBeHidden();
  await expect(reply).toBeFocused();
});

test("deleting a comment leaves the keyboard among the comments", async ({ page }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to tidy under.");
  await page.request.post(`/api/v1/posts/${spark}/comments`, { data: { body: "On second thought." } });
  await page.goto(`/p/${spark}`);

  await page.getByRole("button", { name: "Comment options" }).press("Enter");
  await page.getByRole("menuitem", { name: "Delete" }).press("Enter");
  await page.getByRole("button", { name: "Delete comment" }).press("Enter");
  await expect(page.getByText("On second thought.")).toBeHidden();
  await expect(page.getByRole("region", { name: "Comments" })).toBeFocused();
});
