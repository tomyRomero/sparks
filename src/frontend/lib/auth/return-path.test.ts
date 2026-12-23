import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./return-path";

describe("safeReturnPath", () => {
  it.each(["/messages?c=4", "/search?q=tide&kind=haiku", "/p/7#comments"])("keeps %s", (next) => {
    expect(safeReturnPath(next)).toBe(next);
  });

  it.each([
    null,
    undefined,
    "",
    "messages",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    // Dropped when the address is parsed, which leaves "//evil.example".
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "\t//evil.example",
    // Resolves to the path "//evil.example", which would leave the site on its own.
    "/.//evil.example",
    "/p/..//evil.example",
    "//",
  ])("sends %j home instead", (next) => {
    expect(safeReturnPath(next)).toBe("/");
  });
});
