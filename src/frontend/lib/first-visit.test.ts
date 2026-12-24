import { expect, it } from "vitest";
import { isFirstVisit, readHidden } from "./first-visit";
import { sampleProfile } from "./testing/samples";

const joinedAt = "2026-09-30T12:00:00Z";
const after = (days: number) => Date.parse(joinedAt) + days * 24 * 60 * 60 * 1000;

it("shows the first steps to a new member with some left to do", () => {
  const started = sampleProfile({ joinedAt, avatarUrl: null, followingCount: 2, postCount: 1 });
  expect(isFirstVisit(started, after(3))).toBe(true);
  expect(isFirstVisit(started, after(31))).toBe(false);
  expect(isFirstVisit({ ...started, avatarUrl: "/files/avatars/1/a.png" }, after(3))).toBe(false);
});

it("reads which parts were hidden, and ignores the rest of the cookie", () => {
  expect(readHidden(undefined)).toEqual([]);
  expect(readHidden("people")).toEqual(["people"]);
  expect(readHidden("start.people.<script>")).toEqual(["start", "people"]);
});
