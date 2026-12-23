import type { SparkKind } from "@/lib/api/types";

export type KindInfo = {
  kind: SparkKind;
  /** What a spark of this kind is called beside its age: "Film, 2 days ago". */
  label: string;
  /** What one is called in a sentence: "liked your film". */
  noun: string;
  /** What it's called when several are chosen or none are found: "No films this week." */
  plural: string;
};

export const kinds: KindInfo[] = [
  { kind: "movieScript", label: "Film", noun: "film", plural: "films" },
  { kind: "bookPlot", label: "Book", noun: "book", plural: "books" },
  { kind: "artwork", label: "Artwork", noun: "artwork", plural: "artworks" },
  { kind: "fashion", label: "Fashion", noun: "fashion look", plural: "fashion" },
  { kind: "photography", label: "Photo", noun: "photo", plural: "photos" },
  { kind: "haiku", label: "Haiku", noun: "haiku", plural: "haiku" },
  { kind: "quote", label: "Quote", noun: "quote", plural: "quotes" },
  { kind: "joke", label: "Joke", noun: "joke", plural: "jokes" },
  { kind: "aphorism", label: "Aphorism", noun: "aphorism", plural: "aphorisms" },
  { kind: "regular", label: "Note", noun: "note", plural: "notes" },
];

const byKind = new Map(kinds.map((info) => [info.kind, info]));

export function kindInfo(kind: SparkKind): KindInfo {
  return byKind.get(kind) ?? byKind.get("regular")!;
}

export function isKind(value: unknown): value is SparkKind {
  return typeof value === "string" && byKind.has(value as SparkKind);
}
