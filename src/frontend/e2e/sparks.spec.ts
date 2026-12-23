import { expect, signUp, test } from "./support";

test("a member writes a haiku, likes it and starts the conversation", async ({ page }) => {
  await signUp(page);
  const lines = ["Tests run in the dark", "a browser clicks through the night", "every check turns green"];

  await page.goto("/create");
  // The radio is visually hidden; members pick the drawing that labels it.
  const haiku = page.getByRole("radio", { name: "Haiku" });
  await page.locator("label").filter({ has: haiku }).click();
  await expect(haiku).toBeChecked();
  await page.getByRole("button", { name: "Write it yourself" }).click();
  await page.getByRole("textbox", { name: "First line" }).click();
  for (const line of lines) {
    await page.keyboard.type(line);
    await page.keyboard.press("Enter");
  }
  await expect(page.getByRole("textbox", { name: "Second line" })).toHaveText(lines[1]);
  await page.getByRole("button", { name: "Post it" }).click();

  // It stands first on home, where it opens on its own.
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("article").first()).toContainText(lines[2]);
  await page
    .getByRole("article")
    .first()
    .getByRole("link", { name: /comment/i })
    .click();
  await expect(page).toHaveURL(/\/p\/\d+/);
  await page.reload();
  const spark = page.getByRole("article").first();

  const like = spark.getByRole("button", { name: /^Like/ });
  // The heart fills at once; the reload waits for the API to have it.
  const liked = page.waitForResponse((response) => response.url().endsWith("/like"));
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  expect((await liked).ok()).toBe(true);
  await page.reload();
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await expect(like).toContainText("1");

  await page.getByRole("textbox", { name: "Say something about it" }).fill("Reading this back, I'd keep every line.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Reading this back, I'd keep every line.")).toBeVisible();
});
