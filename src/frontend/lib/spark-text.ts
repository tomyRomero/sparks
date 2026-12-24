import type { Post, SparkKind } from "@/lib/api/types";
import { excerpt, excerptAround, matchParts } from "@/lib/text";

export type SparkText = {
  /** A first line "Title: ...", for the kinds that have one. */
  title: string | null;
  /** The rest of the text; for a joke, the setup. */
  text: string;
  /** For a joke, what follows the first blank line. */
  punchline: string | null;
};

const titledKinds: ReadonlySet<SparkKind> = new Set<SparkKind>([
  "movieScript",
  "bookPlot",
  "artwork",
  "fashion",
  "photography",
]);

/** Splits a spark by its kind's layout (see SparkBriefs.cs). Text that doesn't follow it shows as written. */
export function splitSpark(kind: SparkKind, body: string): SparkText {
  if (titledKinds.has(kind)) {
    const titled = /^Title:[ \t]*(\S.*?)[ \t]*(?:\n+([\s\S]*))?$/.exec(body.trim());
    if (titled) return { title: titled[1], text: (titled[2] ?? "").trim(), punchline: null };
  }

  if (kind === "joke") {
    const joke = /^([\s\S]+?)\n[ \t]*\n([\s\S]+)$/.exec(body.trim());
    if (joke) return { title: null, text: joke[1].trim(), punchline: joke[2].trim() };
  }

  return { title: null, text: body.trim(), punchline: null };
}

/** Puts back together what splitSpark takes apart. */
export function joinSpark(kind: SparkKind, { title, text, punchline }: SparkText): string {
  const words = text.trim();
  if (titledKinds.has(kind) && title?.trim()) return `Title: ${oneLine(title)}\n\n${words}`.trim();
  // A blank line is where a joke turns over, so its setup can't have one.
  if (kind === "joke" && punchline?.trim()) return `${words.replace(/\n\s*\n/g, "\n")}\n\n${punchline.trim()}`.trim();
  return words;
}

export const isTitled = (kind: SparkKind) => titledKinds.has(kind);

/** Keeps the spaces, for words still being written. */
export function splitTitle(words: string) {
  const [, title = "", rest = words] = /^Title:[ \t]*([^\n]*)\n*([\s\S]*)$/.exec(words) ?? [];
  return { title, rest };
}

export const joinTitle = (title: string, rest: string) => (title.trim() ? `Title: ${title}\n\n${rest}` : rest);

const oneLine = (text: string) => text.trim().replace(/\s+/g, " ");

/** Its title, or the start of its words. */
export function sparkTitle(kind: SparkKind, body: string): string {
  const { title, text } = splitSpark(kind, body);
  return title ?? excerpt(inOneLine(kind, text), 60);
}

const captionedKinds: ReadonlySet<SparkKind> = new Set<SparkKind>(["artwork", "fashion", "photography"]);

/** Films and books print their own title. */
export const isCaptioned = (kind: SparkKind) => captionedKinds.has(kind);

export function caption(kind: SparkKind, body: string): string | null {
  return isCaptioned(kind) ? splitSpark(kind, body).title : null;
}

const printedKinds: ReadonlySet<SparkKind> = new Set<SparkKind>(["haiku", "quote", "joke", "aphorism"]);
const PRINT_LENGTH = 260;
const HAIKU_LINES = 4;

/** Each cut short enough to read on the strip on a phone. */
export function printedLines(body: string): string[] {
  return haikuLines(body)
    .slice(0, HAIKU_LINES)
    .map((line) => excerpt(line, 70));
}

export function printed(text: string): string {
  return text.length <= PRINT_LENGTH ? text : excerpt(text, PRINT_LENGTH);
}

/** Empty when the object carries them all. */
export function besideText(kind: SparkKind, body: string): string {
  const { text, punchline } = splitSpark(kind, body);
  if (!printedKinds.has(kind)) return text;
  if (kind === "haiku") return printedLines(body).join() === haikuLines(body).join() ? "" : text;
  if (printed(text) === text && printed(punchline ?? "") === (punchline ?? "")) return "";
  return punchline ? `${text}\n\n${punchline}` : text;
}

/** Cut after a sentence; null when it all fits. */
export function shorten(text: string, most = 280): string | null {
  if (text.length <= most) return null;
  let kept = "";
  for (const sentence of text.match(/[^.!?]+(?:[.!?]+["'”’)]*\s*|$)/g) ?? []) {
    if (kept && kept.length + sentence.length > most * 0.86) break;
    kept += sentence;
  }
  // One endless sentence has no good place to stop.
  return kept.length > 0 && kept.length <= most ? kept.trimEnd() : excerpt(text, most);
}

export function haikuLines(body: string): string[] {
  return body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/** The words that matched, and never a joke's punchline. */
export function foundWords({ kind, body, aiPrompt }: Pick<Post, "kind" | "body" | "aiPrompt">, term: string): string {
  const { title, text } = splitSpark(kind, body);
  const idea = aiPrompt && aiPrompt[0].toUpperCase() + aiPrompt.slice(1);
  const words = inOneLine(kind, text);
  const matching = [idea, title, words].find((part) => part && matchParts(part, term).some(({ match }) => match));
  return excerptAround(matching || title || words, term, 88);
}

/** One-line preview: the title if any, never a joke's punchline. */
export function sparkPreview(kind: SparkKind, body: string, max: number): string {
  const { title, text } = splitSpark(kind, body);
  return excerpt(title ?? inOneLine(kind, text), max);
}

/** Marks where each line of a haiku ends. */
function inOneLine(kind: SparkKind, text: string): string {
  return kind === "haiku" ? haikuLines(text).join(" / ") : text;
}
