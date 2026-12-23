import { expect, expectAbove, shareSpark, signUp, test } from "./support";

test("on a phone a scrolled wall says whose it is, above its tabs", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { username, displayName } = await signUp(page);
  for (const body of ["One.", "Two.", "Three.", "Four."])
    await shareSpark(page, `${body}\n\n${"A long note. ".repeat(12)}`);
  await page.goto(`/u/${username}`);
  const small = page.locator("main header").getByText(displayName);
  await expect(page.getByRole("heading", { name: displayName })).toBeInViewport();
  await expect(small).toBeHidden();

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(small).toBeVisible();
  await expectAbove(
    page.getByRole("button", { name: "Back" }),
    page.getByRole("link", { name: "Sparks", exact: true }),
  );
  await expectAbove(page.getByRole("button", { name: "More" }), page.getByRole("link", { name: "Liked" }));
});

test("a haiku keeps its three lines at every width", async ({ page }) => {
  const { username } = await signUp(page);
  await shareSpark(page, "Script pages scattered\nthe lighthouse scene rewritten\nfor the seventh time", "haiku");
  await page.goto(`/u/${username}`);
  const line = page.getByText("the lighthouse scene rewritten");
  await expect(line).toBeVisible();
  for (const width of [320, 390, 768, 1200]) {
    await page.setViewportSize({ width, height: 844 });
    const wraps = await line.evaluate((element) => {
      const { paddingRight, width } = getComputedStyle(element.parentElement!);
      const words = document.createRange();
      words.selectNodeContents(element);
      return {
        lines: words.getClientRects().length,
        over: element.scrollWidth - (parseFloat(width) - parseFloat(paddingRight)),
      };
    });
    expect(wraps.lines, `${width}`).toBe(1);
    expect(wraps.over, `${width}`).toBeLessThanOrEqual(0);
  }
});

test("a wall nobody has says so", async ({ page }) => {
  await page.goto("/u/nobody_by_this_name");
  await expect(page.getByRole("heading", { name: "Nothing here." })).toBeVisible();
});
