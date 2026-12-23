import { test as base, expect, type Locator, type Page } from "@playwright/test";
import type { SparkKind } from "@/lib/api/types";

export { expect };

/** The usual fixtures, plus a second member's page in a browser context of its own. */
export const test = base.extend<{ otherPage: Page }>({
  otherPage: async ({ browser, baseURL }, provide) => {
    const context = await browser.newContext({ baseURL });
    await provide(await context.newPage());
    await context.close();
  },
});

export type Account = { username: string; displayName: string; email: string; password: string };

/** Details for a member no other test uses, so tests can run in any order, at once. */
export function newAccount(): Account {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const username = `e2e_${id}`;
  return {
    username,
    displayName: `Tester ${id.slice(-4).toUpperCase()}`,
    email: `${username}@sparks.test`,
    password: `pw-${id}-${Math.random().toString(36).slice(2)}`,
  };
}

/**
 * Signs a new member up through the API, on the page's browser context, so
 * the page is signed in as them. Tests that aren't about signing up start here.
 */
export async function signUp(page: Page, account = newAccount()): Promise<Account> {
  const response = await page.request.post("/api/v1/auth/signup", {
    data: {
      email: account.email,
      username: account.username,
      displayName: account.displayName,
      password: account.password,
    },
  });
  expect(response.ok(), await response.text()).toBe(true);
  return account;
}

/** Skips a test where there's no demo to try. In CI there always is, so a broken one fails there. */
export async function needsDemo(page: Page) {
  const { available } = await (await page.request.get("/api/v1/auth/demo")).json();
  test.skip(!available && !process.env.CI, "This API has no demo (Demo__SignIn).");
}

/** Shares a spark through the API, for tests about what happens to one. */
export async function shareSpark(
  page: Page,
  body: string,
  kind: SparkKind = "regular",
  imageKey?: string,
): Promise<number> {
  const response = await page.request.post("/api/v1/posts", { data: { kind, body, imageKey } });
  expect(response.ok(), await response.text()).toBe(true);
  return ((await response.json()) as { id: number }).id;
}

/** One is clear of the other below it, not behind it. */
export async function expectAbove(upper: Locator, lower: Locator) {
  const [above, below] = await Promise.all([upper.boundingBox(), lower.boundingBox()]);
  expect(above!.y + above!.height).toBeLessThan(below!.y);
}
