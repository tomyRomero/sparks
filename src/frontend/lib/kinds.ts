import {
  BookOpen,
  Camera,
  Clapperboard,
  Feather,
  Laugh,
  Lightbulb,
  Palette,
  PenLine,
  Quote,
  Shirt,
  type LucideIcon,
} from "lucide-react";
import type { SparkKind } from "@/lib/api/types";

export type KindInfo = {
  kind: SparkKind;
  /** What a spark of this kind is called beside its age: "Film, 2 days ago". */
  label: string;
  /** What it's called when several are chosen or none are found: "No films this week." */
  plural: string;
  icon: LucideIcon;
};

export const kinds: KindInfo[] = [
  {
    kind: "movieScript",
    label: "Film",
    plural: "films",
    icon: Clapperboard,
  },
  {
    kind: "bookPlot",
    label: "Book",
    plural: "books",
    icon: BookOpen,
  },
  {
    kind: "artwork",
    label: "Artwork",
    plural: "artworks",
    icon: Palette,
  },
  {
    kind: "fashion",
    label: "Fashion",
    plural: "fashion",
    icon: Shirt,
  },
  {
    kind: "photography",
    label: "Photo",
    plural: "photos",
    icon: Camera,
  },
  {
    kind: "haiku",
    label: "Haiku",
    plural: "haiku",
    icon: Feather,
  },
  {
    kind: "quote",
    label: "Quote",
    plural: "quotes",
    icon: Quote,
  },
  {
    kind: "joke",
    label: "Joke",
    plural: "jokes",
    icon: Laugh,
  },
  {
    kind: "aphorism",
    label: "Aphorism",
    plural: "aphorisms",
    icon: Lightbulb,
  },
  {
    kind: "regular",
    label: "Note",
    plural: "notes",
    icon: PenLine,
  },
];

const byKind = new Map(kinds.map((info) => [info.kind, info]));

export function kindInfo(kind: SparkKind): KindInfo {
  return byKind.get(kind) ?? byKind.get("regular")!;
}

export function isKind(value: unknown): value is SparkKind {
  return typeof value === "string" && byKind.has(value as SparkKind);
}
