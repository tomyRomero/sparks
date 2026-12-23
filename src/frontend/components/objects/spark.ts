import type { Post, UserSummary } from "@/lib/api/types";
import { haikuLines, sparkTitle } from "@/lib/spark-text";
import type { Field } from "./printed";

/** What an object is made from. */
export type Spark = Pick<Post, "kind" | "body" | "imageUrl"> & { author: Pick<UserSummary, "displayName"> };

export type ObjectProps = {
  spark: Spark;
  /** How wide its picture shows, for the browser to choose a file by. */
  sizes: string;
  /** Load the picture straight away: it's likely the largest thing on screen. */
  eager?: boolean;
  /** What can be written on it, while it's being made. */
  fields?: Fields;
};

/** The words an object carries that its maker can write in place. */
export type Fields = {
  title?: Field;
  text?: Field;
  punchline?: Field;
  /** A haiku's, one by one. */
  lines?: Field[];
};

/** A number that stays the same for the same words, to pick one of a few looks by. */
export function pick(words: string, choices: number): number {
  let value = 0;
  for (const char of words) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value % choices;
}

const skies = ["day", "dawn", "night"] as const;

export function skyOf(body: string) {
  return skies[(haikuLines(body)[0] ?? "").length % skies.length];
}

/** A jacket comes in two colours. */
export function jacketOf({ body }: Pick<Spark, "body">): "ember" | "sea" {
  return sparkTitle("bookPlot", body).length % 2 === 0 ? "sea" : "ember";
}

/** The pale version of its own colour that a spark stands on, as a CSS value. */
export function groundOf(spark: Pick<Spark, "kind" | "body">): string {
  switch (spark.kind) {
    case "movieScript":
      return "var(--ground-film)";
    case "bookPlot":
      return jacketOf(spark) === "sea" ? "var(--ground-book-sea)" : "var(--ground-book)";
    case "artwork":
      return "var(--ground-artwork)";
    case "fashion":
      return "var(--ground-fashion)";
    case "photography":
      return "var(--ground-photo)";
    case "haiku":
      return `var(--ground-${skyOf(spark.body)})`;
    case "quote":
      return "var(--ground-quote)";
    case "joke":
      return "var(--ground-joke)";
    case "aphorism":
      return "var(--ground-aphorism)";
    case "regular":
      return "var(--ground-note)";
  }
}
