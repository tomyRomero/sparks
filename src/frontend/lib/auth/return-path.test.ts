import { describe, expect, it } from "vitest";
import { safeReturnPath, signInHref, signUpHref } from "./return-path";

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

describe("the way back through the sign-in pages", () => {
  it("carries the page and its query", () => {
    expect(signInHref("/search?q=tide&kind=haiku")).toBe("/sign-in?next=%2Fsearch%3Fq%3Dtide%26kind%3Dhaiku");
    expect(signUpHref("/p/7")).toBe("/sign-up?next=%2Fp%2F7");
  });

  it("leaves home out, since that's where they lead anyway", () => {
    expect(signInHref("/")).toBe("/sign-in");
    expect(signUpHref("/")).toBe("/sign-up");
  });
});
