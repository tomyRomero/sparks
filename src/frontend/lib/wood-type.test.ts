import { describe, expect, it } from "vitest";
import { lockUp, woodWidth } from "./wood-type";

describe("lockUp", () => {
  it("breaks a saying into lines of like length", () => {
    const lines = lockUp("We don’t find time. We decide what it’s for.").map((line) => line.text);
    expect(lines).toEqual(["We don’t", "find time.", "We decide", "what it’s for."]);
  });

  it("makes every line as wide as the measure", () => {
    for (const { text, size } of lockUp("The map is not the territory but it is a very good start")) {
      expect(woodWidth(text) * size).toBeCloseTo(1);
    }
  });

  it("keeps a short word from filling the block", () => {
    expect(lockUp("No.", { maxSize: 0.3 })).toEqual([{ text: "No.", size: 0.3 }]);
  });

  it("keeps every word, however many", () => {
    const words = Array.from({ length: 120 }, (_, index) => `word${index}`).join(" ");
    expect(
      lockUp(words)
        .map((line) => line.text)
        .join(" "),
    ).toBe(words);
  });

  it("counts an accented letter as wide as the letter", () => {
    expect(woodWidth("é")).toBe(woodWidth("e"));
  });
});
