import { expect, it } from "vitest";
import { lockUp } from "./wood-type";

it("keeps every word, however many", () => {
  const words = Array.from({ length: 120 }, (_, index) => `word${index}`).join(" ");
  expect(
    lockUp(words)
      .map((line) => line.text)
      .join(" "),
  ).toBe(words);
});
