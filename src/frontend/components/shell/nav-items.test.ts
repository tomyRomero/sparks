import { expect, it } from "vitest";
import { isActive, isYours } from "./nav-items";

it.each([
  ["/u/theo_lark", true],
  ["/settings/profile", true],
  ["/u/nova_reyes", false],
  ["/u/theo_lark/followers", false],
])("says whether %s is your own place", (pathname, yours) => {
  expect(isYours("/u/theo_lark", pathname)).toBe(yours);
});

it("keeps Home for the feed alone", () => {
  expect(isActive("/", "/")).toBe(true);
  expect(isActive("/", "/search")).toBe(false);
  expect(isActive("/messages", "/messages/4")).toBe(true);
});
