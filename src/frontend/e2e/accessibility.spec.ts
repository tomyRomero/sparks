import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";
import { test as base, expect, shareSpark, signUp } from "./support";

// WCAG 2.2 AA, plus axe's best practices.
const rules = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

type Member = {
  username: string;
  spark: number;
  chat: number;
  comment: number;
  storageState: Awaited<ReturnType<BrowserContext["storageState"]>>;
};

/** One member per worker, with a spark to open, so each page needn't sign up again. */
const test = base.extend<object, { member: Member }>({
  member: [
    async ({ browser }, provide, workerInfo) => {
      const context = await browser.newContext({ baseURL: workerInfo.project.use.baseURL });
      const page = await context.newPage();
      const { username } = await signUp(page);
      const spark = await shareSpark(page, "Checking every page with axe, one spark at a time.");
      // Its title and logline match the guest search, on the card that stays dark in either theme.
      await shareSpark(
        page,
        "Title: The Last Spark\n\nA projectionist finds a reel that plays a different film every night.",
        "movieScript",
      );
      const friend = await browser.newContext({ baseURL: workerInfo.project.use.baseURL });
      const theirs = await friend.newPage();
      const chat = await startChat(theirs, username, spark);
      const comment = await answer(theirs, `posts/${spark}/comments`);
      await answer(page, `comments/${comment}/replies`);
      await provide({ username, spark, chat, comment, storageState: await context.storageState() });
      await friend.close();
      await context.close();
    },
    { scope: "worker" },
  ],
});

/** Someone new writes to them and shares a spark. */
async function startChat(page: Page, username: string, spark: number): Promise<number> {
  await signUp(page);
  const { id } = (await (await page.request.post("/api/v1/conversations", { data: { username } })).json()) as {
    id: number;
  };
  for (const message of [{ body: "Is this one yours?" }, { body: "", sharedPostId: spark }]) {
    expect((await page.request.post(`/api/v1/conversations/${id}/messages`, { data: message })).ok()).toBe(true);
  }
  return id;
}

/** Says something under a spark or a comment. */
async function answer(page: Page, path: string): Promise<number> {
  const said = await page.request.post(`/api/v1/${path}`, { data: { body: "Every page, one at a time." } });
  return ((await said.json()) as { id: number }).id;
}

const guestPages: Record<string, string> = {
  home: "/",
  "sign in": "/sign-in",
  "sign up": "/sign-up",
  "forgotten password": "/forgot-password",
  "new password": "/reset-password?token=abc",
  "old link": "/reset-password",
  search: "/search?q=spark",
  "empty search": "/search",
  missing: "/nowhere",
};

const memberPages: Record<string, (member: Member) => string> = {
  home: () => "/",
  following: () => "/?feed=following",
  "new spark": () => "/create",
  spark: ({ spark }) => `/p/${spark}`,
  comment: ({ comment }) => `/c/${comment}`,
  activity: () => "/activity",
  messages: () => "/messages",
  conversation: ({ chat }) => `/messages/${chat}`,
  profile: ({ username }) => `/u/${username}`,
  followers: ({ username }) => `/u/${username}/followers`,
  settings: () => "/settings/profile",
};

async function expectNoViolations(page: Page, path: string, prepare?: () => Promise<void>) {
  await page.goto(path);
  await prepare?.();
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).withTags(rules).analyze();
  const found = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
  expect(found, `axe on ${path}`).toEqual([]);
}

test("a page with something unread passes axe", async ({ page, otherPage }) => {
  await signUp(page);
  const spark = await shareSpark(page, "A lighthouse that only shines for lost letters.");
  await signUp(otherPage);
  expect((await otherPage.request.put(`/api/v1/posts/${spark}/like`)).ok()).toBe(true);

  await expectNoViolations(page, "/");
  await expect(page.getByRole("link", { name: "Activity, 1 unread" })).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`in ${colorScheme}`, () => {
    test.use({ colorScheme });

    for (const [name, path] of Object.entries(guestPages)) {
      test(`a guest's ${name} page passes axe`, async ({ page }) => {
        await expectNoViolations(page, path);
      });
    }

    test.describe("signed in", () => {
      test.use({ storageState: async ({ member }, provide) => provide(member.storageState) });

      for (const [name, path] of Object.entries(memberPages)) {
        test(`a member's ${name} page passes axe`, async ({ page, member }) => {
          await expectNoViolations(page, path(member));
        });
      }

      test("a spark open over a member's page passes axe", async ({ page, member }) => {
        await expectNoViolations(page, `/u/${member.username}`, async () => {
          await page.getByRole("link", { name: /Open the film by/ }).click();
          await expect(page.getByRole("dialog", { name: /^Film by/ })).toBeVisible();
        });
      });
    });
  });
}
