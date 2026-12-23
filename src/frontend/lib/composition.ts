import type { Draft, SparkKind } from "@/lib/api/types";
import type { ComposeDraft, DraftImage, WrittenDraft } from "@/lib/compose-draft";
import { kinds } from "@/lib/kinds";
import { joinSpark, type SparkText, splitSpark } from "@/lib/spark-text";

/** What stands on a spark being written, and where it came from. */
type Written = {
  words: SparkText;
  /** The idea the AI drafted the words from; null once they're the member's own. */
  draftedFrom: string | null;
  /** What the AI would paint for it. */
  imagePrompt: string;
};

/** A spark while it's being made. */
export type Composition = Written & {
  /** The AI drafts it from an idea; otherwise the member writes it. */
  withAi: boolean;
  kind: SparkKind;
  idea: string;
  image: DraftImage | null;
  /** The last draft of each kind, to come back to while it's as the AI left it. */
  drafts: Partial<Record<SparkKind, Written>>;
  /** What a draft, or starting over, took the place of. */
  setAside: SetAside | null;
};

type SetAside = Pick<Composition, "withAi" | "kind" | "idea" | "image" | keyof Written>;

export type ComposeAction =
  | { type: "pick"; kind: SparkKind }
  | { type: "think"; idea: string }
  | { type: "write"; words: Partial<SparkText> }
  | { type: "describe"; imagePrompt: string }
  | { type: "picture"; image: DraftImage | null }
  | { type: "drafted"; from: string; draft: Draft }
  | { type: "use-ai"; withAi: boolean }
  | { type: "start-over" }
  | { type: "bring-back" };

export const FIRST_KIND = kinds[0].kind;

const nothing: Written = { words: { title: null, text: "", punchline: null }, draftedFrom: null, imagePrompt: "" };

export const blank: Composition = {
  ...nothing,
  withAi: true,
  kind: FIRST_KIND,
  idea: "",
  image: null,
  drafts: {},
  setAside: null,
};

const isBlank = ({ title, text, punchline }: SparkText) => !`${title ?? ""}${text}${punchline ?? ""}`.trim();

/** Nothing of the member's own is in the words: they're empty, or as the AI wrote them. */
const isUntouched = ({ words, drafts, kind }: Composition) => isBlank(words) || words === drafts[kind]?.words;

const setAsideOf = ({ withAi, kind, idea, image, words, draftedFrom, imagePrompt }: Composition): SetAside => ({
  withAi,
  kind,
  idea,
  image,
  words,
  draftedFrom,
  imagePrompt,
});

export function compose(state: Composition, action: ComposeAction): Composition {
  switch (action.type) {
    case "pick": {
      if (action.kind === state.kind) return state;
      if (isUntouched(state)) return { ...state, ...nothing, ...state.drafts[action.kind], kind: action.kind };
      const { title, text, punchline } = state.words;
      const all = [title, text, punchline].filter(Boolean).join("\n\n");
      // From one titled kind to another, "Title: ..." reads back as it was.
      const words = splitSpark(action.kind, joinSpark(action.kind, { title, text, punchline }));
      const kept = words.title === title && words.punchline === punchline;
      return { ...state, kind: action.kind, words: kept ? words : splitSpark(action.kind, all) };
    }
    case "think":
      return { ...state, idea: action.idea };
    case "write": {
      const words = { ...state.words, ...action.words };
      return { ...state, words, draftedFrom: isBlank(words) ? null : state.draftedFrom };
    }
    case "describe":
      return { ...state, imagePrompt: action.imagePrompt };
    case "picture":
      return { ...state, image: action.image };
    case "drafted": {
      const written: Written = {
        words: splitSpark(state.kind, action.draft.body),
        draftedFrom: action.from,
        imagePrompt: action.draft.imagePrompt ?? "",
      };
      return {
        ...state,
        ...written,
        drafts: { ...state.drafts, [state.kind]: written },
        setAside: isUntouched(state) ? state.setAside : setAsideOf(state),
      };
    }
    case "use-ai":
      // The AI doesn't write notes.
      return action.withAi && state.kind === "regular"
        ? { ...compose(state, { type: "pick", kind: FIRST_KIND }), withAi: true }
        : { ...state, withAi: action.withAi };
    case "start-over":
      return { ...blank, withAi: state.withAi, kind: state.kind, setAside: setAsideOf(state) };
    case "bring-back": {
      const empty = isBlank(state.words) && !state.image;
      return state.setAside ? { ...state, ...state.setAside, setAside: empty ? null : setAsideOf(state) } : state;
    }
  }
}

/** Whether an idea is asked for: notes are always the member's own. */
export const asksForIdea = ({ withAi, kind }: Composition) => withAi && kind !== "regular";

export const bodyOf = ({ kind, words }: Composition) => joinSpark(kind, words);

/** As the browser keeps it, but for when. */
export function toDraft(composition: Composition): Omit<ComposeDraft, "savedAt"> {
  const { setAside } = composition;
  return { ...toWritten(composition), setAside: setAside && toWritten(setAside) };
}

export function fromDraft({ setAside, ...draft }: ComposeDraft): Composition {
  return { ...blank, ...fromWritten(draft), setAside: setAside && fromWritten(setAside) };
}

function toWritten({ withAi, kind, idea, draftedFrom, words, imagePrompt, image }: SetAside): WrittenDraft {
  return { withAi, kind, idea, draftedFrom, body: joinSpark(kind, words), imagePrompt, image };
}

function fromWritten({ withAi, kind, idea, draftedFrom, body, imagePrompt, image }: WrittenDraft): SetAside {
  return { withAi, kind, idea, draftedFrom, words: splitSpark(kind, body), imagePrompt, image };
}
