import { expect, expectAbove, shareSpark, signUp, test } from "./support";

test.use({ viewport: { width: 390, height: 600 } });

test("a comment is answered on its own page, and leads back to what it's on", async ({ page, otherPage }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A spark to talk about.");
  const { displayName } = await signUp(otherPage);
  await otherPage.request.post(`/api/v1/posts/${spark}/comments`, { data: { body: "Who wrote the ending?" } });

  await page.goto("/activity");
  await page.getByRole("link", { name: `${displayName} commented on your note` }).click();
  await expect(page.getByRole("article", { name: `Comment by ${displayName}` })).toContainText("Who wrote the ending?");
  const line = page.getByRole("textbox", { name: `Reply to ${displayName}` });
  const replies = page.getByRole("region", { name: "Replies" });
  for (const words of ["My sister did.", "She won’t say how."]) {
    await line.fill(words);
    await line.press("Enter");
    await expect(replies.getByText(words)).toBeVisible();
  }

  await replies.getByRole("button", { name: "Edit" }).last().click();
  await expect(line).toBeHidden();
  await expectAbove(replies.getByRole("button", { name: "Save" }), page.getByRole("navigation", { name: "Main" }));
  await replies.getByRole("button", { name: "Cancel" }).click();

  await replies
    .getByRole("link", { name: "ago" })
    .or(replies.getByRole("link", { name: "just now" }))
    .first()
    .click();
  await expect(page.getByRole("article", { name: /^Comment by/ })).toContainText("My sister did.");
  await page.getByRole("article").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete comment" }).click();
  await expect(page.getByRole("article", { name: `Comment by ${displayName}` })).toBeVisible();
  await expect(replies.getByText("My sister did.")).toBeHidden();

  await page.getByRole("link", { name: /A spark to talk about/ }).click();
  await expect(page.getByRole("dialog")).toContainText("She won’t say how.");
});

test("a comment that's gone says so", async ({ page }) => {
  await signUp(page);
  await page.goto("/c/999999999");
  await expect(page.getByRole("heading", { name: "Nothing here." })).toBeVisible();
});
