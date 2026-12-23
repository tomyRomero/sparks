import { describe, expect, it } from "vitest";
import { briefAge, clockTime, dayLabel, fullDate, lastActive, monthAndYear, sameDay, spokenAge, timeAgo } from "./time";

const clock = { now: Date.parse("2026-09-30T12:00:00Z") };

describe("timeAgo", () => {
  it.each([
    ["2026-09-30T11:59:30Z", "now"],
    ["2026-09-30T11:55:00Z", "5m"],
    ["2026-09-30T09:00:00Z", "3h"],
    ["2026-09-28T12:00:00Z", "2d"],
    ["2026-09-12T12:00:00Z", "Sep 12"],
    ["2025-12-24T12:00:00Z", "Dec 24, 2025"],
  ])("shows %s as %s", (iso, expected) => {
    expect(timeAgo(iso, clock)).toBe(expected);
  });
});

describe("spokenAge", () => {
  it.each([
    ["2026-09-30T11:59:30Z", "just now"],
    ["2026-09-30T11:59:00Z", "1 minute ago"],
    ["2026-09-30T09:00:00Z", "3 hours ago"],
    ["2026-09-29T12:00:00Z", "yesterday"],
    ["2026-09-28T12:00:00Z", "2 days ago"],
    ["2026-09-12T12:00:00Z", "Sep 12"],
  ])("says %s as %s", (iso, expected) => {
    expect(spokenAge(iso, clock)).toBe(expected);
  });
});

describe("briefAge", () => {
  it.each([
    ["2026-09-30T11:59:30Z", "Now"],
    ["2026-09-30T11:00:00Z", "1 hour"],
    ["2026-09-29T12:00:00Z", "Yesterday"],
    ["2026-09-26T12:00:00Z", "4 days"],
    ["2026-09-12T12:00:00Z", "Sep 12"],
  ])("puts %s as %s", (iso, expected) => {
    expect(briefAge(iso, clock)).toBe(expected);
  });
});

describe("lastActive", () => {
  it.each([
    ["2026-09-30T11:59:01Z", "Active just now"],
    ["2026-09-30T11:59:00Z", "Active 1 minute ago"],
    ["2026-09-30T09:00:00Z", "Active 3 hours ago"],
    ["2026-09-23T12:00:01Z", "Active 6 days ago"],
    ["2026-09-23T12:00:00Z", "Active on Sep 23"],
  ])("puts %s as %s", (iso, expected) => {
    expect(lastActive(iso, clock)).toBe(expected);
  });
});

// Built from local times, as the reader's clock sees them, so the tests pass in any time zone.
describe("dayLabel", () => {
  const noon = { now: new Date(2026, 8, 30, 12, 0).getTime() };
  const at = (month: number, date: number, hours = 9, year = 2026) => new Date(year, month, date, hours).toISOString();

  it.each([
    [at(8, 30, 0), "Today"],
    [at(8, 29, 23), "Yesterday"],
    [at(8, 26), "Saturday"],
    [at(8, 23), "Sep 23"],
    [at(11, 24, 9, 2025), "Dec 24, 2025"],
  ])("labels %s as %s", (iso, expected) => {
    expect(dayLabel(iso, noon)).toBe(expected);
  });
});

describe("sameDay", () => {
  it("compares calendar days, not 24-hour spans", () => {
    expect(sameDay(new Date(2026, 8, 30, 0, 5).toISOString(), new Date(2026, 8, 30, 23, 55).toISOString())).toBe(true);
    expect(sameDay(new Date(2026, 8, 29, 23, 55).toISOString(), new Date(2026, 8, 30, 0, 5).toISOString())).toBe(false);
  });

  it("goes by the reader's zone", () => {
    const [evening, morning] = ["2026-09-30T02:00:00Z", "2026-09-30T14:00:00Z"];
    expect(sameDay(evening, morning, "UTC")).toBe(true);
    expect(sameDay(evening, morning, "America/New_York")).toBe(false);
  });
});

describe("a time zone", () => {
  const iso = "2027-01-01T02:30:00Z";
  const newYork = { now: Date.parse("2027-01-01T04:00:00Z"), timeZone: "America/New_York" };

  it("sets the date, the time and the year", () => {
    expect(fullDate(iso, newYork)).toBe("Dec 31, 2026, 9:30 PM");
    expect(clockTime(iso, newYork)).toBe("9:30 PM");
    expect(monthAndYear(iso, newYork)).toBe("December 2026");
  });

  it("sets which day is today, and which year is this one", () => {
    expect(dayLabel(iso, newYork)).toBe("Today");
    expect(dayLabel(iso, { ...newYork, now: Date.parse("2027-01-01T06:00:00Z") })).toBe("Yesterday");
    expect(timeAgo("2026-03-02T12:00:00Z", newYork)).toBe("Mar 2");
  });
});
