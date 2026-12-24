import { expect, signUp, test } from "./support";

test("a message arrives in the other member's open chat without a reload", async ({ page, otherPage }) => {
  const sender = await signUp(page);
  const recipient = await signUp(otherPage);

  await page.goto(`/u/${recipient.username}`);
  await page.getByRole("region", { name: "Profile" }).getByRole("button", { name: "Message", exact: true }).click();
  await expect(page).toHaveURL(/\/messages\/\d+$/);

  await otherPage.goto(new URL(page.url()).pathname);
  await expect(otherPage.getByRole("textbox", { name: `Message ${sender.displayName}` })).toBeVisible();

  await page.getByRole("textbox", { name: `Message ${recipient.displayName}` }).fill("Hello from the end-to-end suite");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(otherPage.getByRole("list", { name: sender.displayName })).toContainText(
    "Hello from the end-to-end suite",
  );
});

test("Back to a conversation shows what was said since it was first opened", async ({ page, otherPage }) => {
  await signUp(page);
  const recipient = await signUp(otherPage);
  await page.goto(`/u/${recipient.username}`);
  await page.getByRole("button", { name: "Message", exact: true }).click();
  await page.getByRole("textbox", { name: `Message ${recipient.displayName}` }).fill("Said just now");
  await page.getByRole("button", { name: "Send" }).click();
  const mine = page.getByRole("list", { name: "You" });
  await expect(mine).toContainText("Said just now");

  await page.getByRole("link", { name: "Activity" }).first().click();
  await expect(page.getByText("When someone likes or answers your sparks")).toBeVisible();
  await page.goBack();
  await expect(mine).toContainText("Said just now");
});

test("a message written with no network goes once there is one", async ({ page, otherPage, context }) => {
  await signUp(page);
  const recipient = await signUp(otherPage);
  await page.goto(`/u/${recipient.username}`);
  await page.getByRole("button", { name: "Message", exact: true }).click();
  const box = page.getByRole("textbox", { name: `Message ${recipient.displayName}` });
  await expect(box).toBeVisible();

  await context.setOffline(true);
  await box.fill("From a tunnel");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Not sent yet.")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole("list", { name: "You", exact: true })).toContainText("From a tunnel");
  await expect(page.getByText("Not sent yet.")).toHaveCount(0);
});
