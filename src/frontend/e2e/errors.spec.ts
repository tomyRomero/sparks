import { type BrowserContext, expect, test } from "@playwright/test";
import { Outage } from "./outage";

const outage = new Outage();

test.describe.configure({ mode: "serial" });
test.beforeAll(() => outage.start());
test.afterAll(() => outage.stop());

test.beforeEach(async ({ page }) => {
  // The browser's own calls aren't what these tests are about.
  await page.route("**/api/v1/**", (route) => route.fulfill({ json: { items: [], nextCursor: null, count: 0 } }));
  await page.route(/\/api\/v1\/(presence|users\/me\/suggestions)/, (route) => route.fulfill({ json: [] }));
  await page.route("**/hubs/**", (route) => route.abort());
  outage.fails = () => true;
});

const signIn = (context: BrowserContext) =>
  context.addCookies([{ name: "sparks_access", value: "stub", url: outage.url }]);

test("a guest's page that failed loads when they try again", async ({ page }) => {
  await page.goto(outage.url);
  await expect(page.getByRole("heading", { name: "This page didn't load" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();

  outage.fails = () => false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("The lights came back on.")).toBeVisible();
});

test("a member gets a page that recovers when even the frame can't load", async ({ page, context }) => {
  await signIn(context);
  await page.goto(outage.url);
  await expect(page.getByRole("heading", { name: "Sparks didn't load" })).toBeVisible();

  outage.fails = () => false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("The lights came back on.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Mira Vale Your wall" })).toBeVisible();
});

test("messages keep the navigation when the inbox can't load", async ({ page, context }) => {
  await signIn(context);
  outage.fails = (path) => path === "/api/v1/conversations";
  await page.goto(`${outage.url}/messages`);
  await expect(page.getByRole("heading", { name: "This page didn't load" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();

  outage.fails = () => false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Messages" })).toBeVisible();
});
