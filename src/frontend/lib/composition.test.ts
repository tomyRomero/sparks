import { describe, expect, it } from "vitest";
import {
  asksForIdea,
  blank,
  bodyOf,
  type ComposeAction,
  compose,
  type Composition,
  fromDraft,
  toDraft,
} from "./composition";

const run = (...actions: ComposeAction[]) => actions.reduce(compose, blank);
const drafted: ComposeAction = {
  type: "drafted",
  from: "a lighthouse nobody visits",
  draft: { body: "Title: Out of Season\n\nEleven ships arrive.", imagePrompt: "A lighthouse at night" },
};
const write = (text: string): ComposeAction => ({ type: "write", words: { text } });
const pick = (kind: Composition["kind"]): ComposeAction => ({ type: "pick", kind });

describe("a draft", () => {
  it("fills an empty spark, and remembers the idea it came from", () => {
    const state = run(drafted);
    expect(state.words).toEqual({ title: "Out of Season", text: "Eleven ships arrive.", punchline: null });
    expect(state.draftedFrom).toBe("a lighthouse nobody visits");
    expect(state.setAside).toBeNull();
  });

  it("puts the member's own words aside, to bring back and to change their mind again", () => {
    const state = run(write("Mine"), drafted);
    const back = compose(state, { type: "bring-back" });
    expect(back.words.text).toBe("Mine");
    expect(back.draftedFrom).toBeNull();
    expect(compose(back, { type: "bring-back" }).words.title).toBe("Out of Season");
  });

  it("replaces an untouched draft without setting it aside", () => {
    expect(run(drafted, drafted).setAside).toBeNull();
    expect(run(drafted, write("Twelve ships arrive."), drafted).setAside?.words.text).toBe("Twelve ships arrive.");
  });

  it("stops counting as a draft once its words are gone", () => {
    const emptied = run(drafted, { type: "write", words: { title: "", text: " " } });
    expect(emptied.draftedFrom).toBeNull();
    expect(compose(emptied, write("Mine")).draftedFrom).toBeNull();
    expect(run(drafted, write("Changed")).draftedFrom).not.toBeNull();
  });
});

describe("changing kind", () => {
  it("starts empty after a draft, and finds the draft again on the way back", () => {
    const book = run(drafted, pick("bookPlot"));
    expect(bodyOf(book)).toBe("");
    expect(book.draftedFrom).toBeNull();
    expect(bodyOf(compose(book, pick("movieScript")))).toBe("Title: Out of Season\n\nEleven ships arrive.");
  });

  it("carries the member's words over, whatever the layout", () => {
    const film = run({ type: "write", words: { title: "Late", text: "She waits." } });
    expect(compose(film, pick("artwork")).words).toEqual({ title: "Late", text: "She waits.", punchline: null });
    const joke = compose(film, pick("joke"));
    expect(joke.words).toEqual({ title: null, text: "Late", punchline: "She waits." });
    expect(compose(joke, pick("quote")).words.text).toBe("Late\n\nShe waits.");
  });

  it("asks for an idea again after a visit to Note", () => {
    const note = run(pick("regular"));
    expect(asksForIdea(note)).toBe(false);
    expect(asksForIdea(compose(note, pick("haiku")))).toBe(true);
  });
});

it("drafts a film from a note, which the AI doesn't write", () => {
  const state = run(pick("regular"), write("The bus was early."), { type: "use-ai", withAi: true });
  expect(state).toMatchObject({ kind: "movieScript", withAi: true, words: { text: "The bus was early." } });
});

it("starting over can be taken back", () => {
  const state = run({ type: "think", idea: "a bus" }, write("Mine"), { type: "start-over" });
  expect(state).toMatchObject({ idea: "", kind: "movieScript", words: { text: "" } });
  expect(compose(state, { type: "bring-back" })).toMatchObject({
    idea: "a bus",
    words: { text: "Mine" },
    setAside: null,
  });
});

it("a spark being written reads back from the browser as it was saved", () => {
  const state = run({ type: "think", idea: "a bus" }, drafted);
  expect(fromDraft({ ...toDraft(state), savedAt: 0 })).toEqual({ ...state, drafts: {} });
  const over = run(write("Mine"), drafted);
  expect(fromDraft({ ...toDraft(over), savedAt: 0 })).toEqual({ ...over, drafts: {} });
});
