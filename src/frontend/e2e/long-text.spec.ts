import type { SparkKind } from "@/lib/api/types";
import { expect, shareSpark, signUp, test } from "./support";

const link = `https://sparks.test/${"abcdefghij".repeat(20)}`;

test.use({ viewport: { width: 390, height: 844 } });

test("a long link wraps on a phone wherever a member can write one", async ({ page }) => {
  test.slow();
  const { username } = await signUp(page);
  await page.request.patch("/api/v1/users/me", { data: { displayName: "W".repeat(50), bio: link } });
  const spark = await shareSpark(page, `Read this ${link}`);
  for (const kind of ["movieScript", "bookPlot", "haiku", "quote", "joke", "aphorism"] satisfies SparkKind[]) {
    await shareSpark(page, `Title: ${link}\n\n${link}`, kind);
  }
  const comment = await page.request.post(`/api/v1/posts/${spark}/comments`, { data: { body: link } });
  const { id } = (await comment.json()) as { id: number };

  const pages = ["/", `/p/${spark}`, `/c/${id}`, `/u/${username}`, `/u/${username}/comments`, `/search?q=${username}`];
  for (const path of pages) {
    await page.goto(path);
    await expect(page.getByText(link.slice(0, 30)).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }
});

test("a very long spark is cut in a list, whatever its kind", async ({ page }) => {
  const { username } = await signUp(page);
  const kinds = ["regular", "movieScript", "bookPlot", "artwork", "fashion", "haiku", "quote", "joke", "aphorism"];
  for (const kind of kinds) await shareSpark(page, "again and again\n".repeat(600), kind as SparkKind);

  await page.goto(`/u/${username}`);
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(kinds.length);
  const heights = await cards.evaluateAll((all) => all.map((card) => card.getBoundingClientRect().height));
  expect(Math.max(...heights)).toBeLessThan(844);
});
