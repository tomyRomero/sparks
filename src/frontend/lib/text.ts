/** What to call someone in a sentence. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0];
}

/** The text on one line, cut at a word with an ellipsis past `max`. */
export function excerpt(text: string, max: number): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  // Cut at the last word break unless that throws away most of the text.
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/** The same, from a little before the first place a term appears when the start would leave it out. */
export function excerptAround(text: string, term: string, max: number): string {
  const line = text.replace(/\s+/g, " ").trim();
  const [before, found] = matchParts(line, term);
  if (!found || before.match || before.text.length + found.text.length < max) return excerpt(line, max);
  const from = line.indexOf(" ", before.text.length - max / 3) + 1;
  return `…${excerpt(line.slice(Math.min(from || before.text.length, before.text.length)), max - 1)}`;
}

export type TextPart = { text: string; match: boolean };

/**
 * Splits text around each place a search term appears, ignoring case as the
 * API's search does, so the matches can be highlighted.
 */
export function matchParts(text: string, term: string): TextPart[] {
  const wanted = term.trim();
  if (!wanted) return [{ text, match: false }];
  const pattern = new RegExp(`(${wanted.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "giu");
  return text
    .split(pattern)
    .map((part, index) => ({ text: part, match: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}

const counts = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** A count, shortened past a thousand: "1.2K". */
export function shortCount(count: number): string {
  return counts.format(count);
}

/** One of a few looks, the same one every time for the same words. */
export function pickBy<T>(words: string, looks: readonly T[]): T {
  let value = 0;
  for (const char of words) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return looks[value % looks.length];
}
