import { describe, expect, it } from "vitest";
import {
  foundWords,
  besideText,
  haikuLines,
  joinSpark,
  joinTitle,
  printedLines,
  shorten,
  sparkPreview,
  sparkTitle,
  splitSpark,
  splitTitle,
} from "./spark-text";

describe("splitSpark", () => {
  it("lifts the title out of a movie script, book plot or artwork", () => {
    expect(splitSpark("movieScript", "Title: The Last Signal\n\nA keeper hears a dead station.")).toEqual({
      title: "The Last Signal",
      text: "A keeper hears a dead station.",
      punchline: null,
    });
    expect(splitSpark("artwork", "Title:  Tide Clock  \nOil on linen.").title).toBe("Tide Clock");
  });

  it("keeps a title with nothing after it", () => {
    expect(splitSpark("bookPlot", "Title: Salt and Static")).toEqual({
      title: "Salt and Static",
      text: "",
      punchline: null,
    });
  });

  it("lifts the name off a photo or an outfit too", () => {
    expect(splitSpark("photography", "Title: Blue hour\n\nThe pier before the lamps.").title).toBe("Blue hour");
    expect(splitSpark("fashion", "A coat cut from a map.").title).toBeNull();
  });

  it("leaves titles alone in kinds that don't have them", () => {
    expect(splitSpark("regular", "Title: not really\n\nJust a spark.").title).toBeNull();
  });

  it("splits a joke at its first blank line", () => {
    expect(splitSpark("joke", "I asked for something strong.\n\nShe handed me the Wi-Fi password.")).toEqual({
      title: null,
      text: "I asked for something strong.",
      punchline: "She handed me the Wi-Fi password.",
    });
    expect(splitSpark("joke", "Setup\n  \nPunch\n\nline").punchline).toBe("Punch\n\nline");
  });

  it("shows a joke without a blank line whole", () => {
    expect(splitSpark("joke", "Why did the developer go broke? Cache.")).toEqual({
      title: null,
      text: "Why did the developer go broke? Cache.",
      punchline: null,
    });
  });
});

describe("haikuLines", () => {
  it("drops blank lines and stray spaces", () => {
    expect(haikuLines(" Autumn wind at dusk\n\nthe streetlights blink\nby one \n")).toEqual([
      "Autumn wind at dusk",
      "the streetlights blink",
      "by one",
    ]);
  });
});

describe("sparkPreview", () => {
  it("prefers the title and never gives away a punchline", () => {
    expect(sparkPreview("movieScript", "Title: The Last Signal\n\nA long logline.", 40)).toBe("The Last Signal");
    expect(sparkPreview("joke", "Setup line.\n\nThe punchline.", 40)).toBe("Setup line.");
  });
});

describe("foundWords", () => {
  const clock = {
    kind: "artwork" as const,
    body: "Title: Tide Clock\n\nA kitchen clock half-sunk in the sea at dawn.",
    aiPrompt: "time slowing down",
  };

  it("shows the words that matched: the idea, the title, then the text", () => {
    expect(foundWords(clock, "time")).toBe("Time slowing down");
    expect(foundWords(clock, "clock")).toBe("Tide Clock");
    expect(foundWords(clock, "kitchen")).toBe("A kitchen clock half-sunk in the sea at dawn.");
  });

  it("falls back to what the spark is called when its author matched", () => {
    expect(foundWords(clock, "kenji")).toBe("Tide Clock");
    expect(foundWords({ kind: "regular", body: "Low tide at five.", aiPrompt: null }, "kenji")).toBe(
      "Low tide at five.",
    );
  });

  it("never gives a joke's punchline away", () => {
    const joke = { kind: "joke" as const, body: "Why did the tide leave?\n\nIt had a wave to catch.", aiPrompt: null };
    expect(foundWords(joke, "wave")).toBe("Why did the tide leave?");
  });

  it("says where a haiku's lines end", () => {
    const haiku = { kind: "haiku" as const, body: "Low tide\nthe boats lean\non nothing", aiPrompt: null };
    expect(foundWords(haiku, "boats")).toBe("Low tide / the boats lean / on nothing");
  });
});

describe("sparkTitle", () => {
  it("is the title, or the start of the words", () => {
    expect(sparkTitle("bookPlot", "Title: Salt and Static\n\nA radio play.")).toBe("Salt and Static");
    expect(sparkTitle("quote", "Every map is a promise. ".repeat(8))).toMatch(/^Every map is .{20,45}…$/);
  });
});

describe("besideText", () => {
  const long = "The lamp turns whether or not a ship is out there. ".repeat(8).trim();

  it("leaves out words the thing carries itself", () => {
    expect(besideText("quote", "A question is half an answer.")).toBe("");
    expect(besideText("joke", "Setup.\n\nPunchline.")).toBe("");
    expect(besideText("haiku", "One\ntwo\nthree")).toBe("");
  });

  it("gives a script or a plot its words without the title", () => {
    expect(besideText("movieScript", "Title: Tide\n\nA keeper wakes.")).toBe("A keeper wakes.");
    expect(besideText("photography", "Closed for winter.")).toBe("Closed for winter.");
  });

  it("gives them whole when the thing had to cut them short", () => {
    expect(besideText("aphorism", long)).toBe(long);
    expect(besideText("joke", `Setup.\n\n${long}`)).toBe(`Setup.\n\n${long}`);
    expect(besideText("haiku", "a\nb\nc\nd\ne")).toBe("a\nb\nc\nd\ne");
    expect(printedLines("a\nb\nc\nd\ne")).toHaveLength(4);
  });
});

describe("shorten", () => {
  it("leaves a text that fits alone", () => {
    expect(shorten("Short enough.")).toBeNull();
  });

  it("stops after a sentence", () => {
    const text = `${"The lamp turns every nine seconds. ".repeat(9)}Nobody comes.`;
    expect(shorten(text)).toBe("The lamp turns every nine seconds. ".repeat(6).trim());
  });

  it("stops at a word when there's no sentence to stop at", () => {
    const cut = shorten("lamp ".repeat(100))!;
    expect(cut.length).toBeLessThanOrEqual(280);
    expect(cut).toMatch(/lamp…$/);
  });
});

describe("joinSpark", () => {
  const parts = { title: null, text: "", punchline: null };

  it("writes what splitSpark reads", () => {
    const film = { title: "Dead Air", text: "A host talks to no one.", punchline: null };
    expect(splitSpark("movieScript", joinSpark("movieScript", film))).toEqual(film);
    const joke = { title: null, text: "I keep a lighthouse.", punchline: "It keeps me up." };
    expect(splitSpark("joke", joinSpark("joke", joke))).toEqual(joke);
  });

  it("keeps a title to one line and a setup without blank lines", () => {
    expect(joinSpark("artwork", { ...parts, title: "Last\nVisitor " })).toBe("Title: Last Visitor");
    expect(joinSpark("joke", { ...parts, text: "One\n\ntwo", punchline: "Three" })).toBe("One\ntwo\n\nThree");
  });

  it("leaves out what a kind has no place for", () => {
    expect(joinSpark("quote", { title: "Late", text: " She waits. ", punchline: "Still." })).toBe("She waits.");
  });
});

it("takes a title apart and puts it back while it's typed, spaces and all", () => {
  expect(splitTitle("Title: The Last \n\nA light.\n")).toEqual({ title: "The Last ", rest: "A light.\n" });
  expect(splitTitle("No title yet.")).toEqual({ title: "", rest: "No title yet." });
  expect(joinTitle("The Last ", "A light.\n")).toBe("Title: The Last \n\nA light.\n");
  expect(joinTitle("", "A light.")).toBe("A light.");
});
