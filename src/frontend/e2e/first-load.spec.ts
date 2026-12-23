import { expect, signUp, test } from "./support";

test("only members download the live connection", async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.url().includes("/_next/static/") && response.url().includes(".js")) scripts.push(response.text());
  });
  const loadsSignalR = async () =>
    (await Promise.all(scripts)).some((script) => script.includes("X-SignalR-User-Agent"));

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(await loadsSignalR()).toBe(false);

  await signUp(page);
  await page.goto("/");
  await expect.poll(loadsSignalR).toBe(true);
});

test("a phone doesn't fetch who's around where it never shows them", async ({ page }) => {
  await signUp(page);
  const asked: string[] = [];
  page.on("request", (request) => asked.push(new URL(request.url()).pathname));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/activity");
  await page.waitForLoadState("networkidle");
  expect(asked).not.toContain("/api/v1/presence/around");

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => asked).toContain("/api/v1/presence/around");
});
