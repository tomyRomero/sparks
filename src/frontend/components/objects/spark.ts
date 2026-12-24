import type { Post, UserSummary } from "@/lib/api/types";
import { haikuLines, sparkTitle } from "@/lib/spark-text";
import type { Field } from "./printed";

export type Spark = Pick<Post, "kind" | "body" | "imageUrl"> &
  Partial<Pick<Post, "imageDescription">> & { author: Pick<UserSummary, "displayName"> };

export type ObjectProps = {
  spark: Spark;
  sizes: string;
  /** Load the picture straight away: it's likely the largest thing on screen. */
  eager?: boolean;
  /** Set while it's being written, to type on the object itself. */
  fields?: Fields;
};

export type Fields = {
  title?: Field;
  text?: Field;
  punchline?: Field;
  lines?: Field[];
};

const skies = ["day", "dawn", "night"] as const;

export function skyOf(body: string) {
  return skies[(haikuLines(body)[0] ?? "").length % skies.length];
}

export function jacketOf({ body }: Pick<Spark, "body">): "ember" | "sea" {
  return sparkTitle("bookPlot", body).length % 2 === 0 ? "sea" : "ember";
}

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
