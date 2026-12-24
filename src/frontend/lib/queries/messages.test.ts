import { describe, expect, it } from "vitest";
import type { SharedSpark } from "@/lib/api/types";
import { mira } from "@/lib/testing/samples";
import { inboxPreview, messagePreview } from "./messages";

const spark = (kind: SharedSpark["kind"], body: string) => ({
  body: "",
  sharedPost: { id: 7, kind, body, imageUrl: null, author: mira, createdAt: "2026-09-30T12:00:00Z" },
});
const clock = spark("artwork", "Title: Tide Clock\n\nBrass and salt.");
const joke = spark("joke", "Why did the tide leave?\n\nIt had a wave to catch.");
const gone = { body: "", sharedPost: null };

describe("a message in one line", () => {
  it("is its words", () => {
    const words = { body: "See you\nthere", sharedPost: null };
    expect(messagePreview(words, 80)).toBe("See you there");
    expect(inboxPreview(words, "Mira", false, 80)).toBe("See you there");
    expect(inboxPreview(words, "Mira", true, 80)).toBe("You: See you there");
  });

  it("says what was shared, and by whom", () => {
    expect(messagePreview(clock, 80)).toBe("Shared an artwork: Tide Clock");
    expect(inboxPreview(clock, "Mira", false, 80)).toBe("Mira shared an artwork: Tide Clock");
    expect(inboxPreview(gone, "Mira", true, 80)).toBe("You shared a spark that was deleted");
  });

  it("keeps a joke's punchline back", () => {
    expect(messagePreview(joke, 80)).toBe("Shared a joke: Why did the tide leave?");
  });
});
