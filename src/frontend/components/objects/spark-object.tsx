import type { SparkKind } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { Aphorism } from "./aphorism";
import { Artwork } from "./artwork";
import { Book } from "./book";
import { Fashion } from "./fashion";
import { Film } from "./film";
import { Haiku } from "./haiku";
import { Joke } from "./joke";
import { Note } from "./note";
import { Photo } from "./photo";
import { Quote } from "./quote";
import { type Fields, groundOf, type ObjectProps, type Spark } from "./spark";
import styles from "./spark-object.module.css";

/**
 * How large a spark's object stands: `small` beside its name, `found` by a
 * search (small, or a card on a computer), in the `feed`,
 * `open` with all its words, or a `draft` beside the form it's written in.
 * On a wall it has no ground of its own and is as wide as it's given: `hung`
 * at its kind's width, or `close` in a row of small ones.
 */
export type ObjectSize = "small" | "found" | "feed" | "open" | "draft" | "hung" | "close";

/** How wide its picture is at each size, for the browser to choose a file by. */
const usualSizes: Record<ObjectSize, string> = {
  small: "160px",
  found: "(min-width: 73.75rem) 320px, 112px",
  feed: "(min-width: 47.5rem) 650px, 100vw",
  open: "(min-width: 55rem) 760px, 100vw",
  draft: "(min-width: 35rem) 520px, 100vw",
  hung: "(min-width: 47.5rem) 520px, 100vw",
  close: "(min-width: 47.5rem) 330px, 50vw",
};

/** Those that stand on the feed's ground rather than fill it (spark-object.module.css). */
const feedSizes: Partial<Record<SparkKind, string>> = {
  movieScript: "(min-width: 37.5rem) 278px, 60vw",
  bookPlot: "(min-width: 37.5rem) 306px, 63vw",
  artwork: "(min-width: 37.5rem) 338px, 64vw",
  joke: "(min-width: 37.5rem) 352px, 68vw",
};

function usualSizeOf(kind: SparkKind, size: ObjectSize): string {
  return (size === "feed" && feedSizes[kind]) || usualSizes[size];
}

type SparkObjectProps = {
  spark: Spark;
  size: ObjectSize;
  /** For its picture, where the thing stands wider than its size usually does. */
  sizes?: string;
  /** For a joke: show its back. */
  turned?: boolean;
  /** Load the picture straight away: it's likely the largest thing on screen. */
  eager?: boolean;
  /** What can be written on it, while it's being made. */
  fields?: Fields;
  className?: string;
};

/** A spark as the thing it is: a film's poster, a book, a framed picture, a sticky note. */
export function SparkObject({ size, sizes, className, ...props }: SparkObjectProps) {
  const { spark } = props;
  const small = size === "small" || size === "found";
  // This small, a note with a picture is its picture.
  const kind = small && spark.kind === "regular" && spark.imageUrl ? "photography" : spark.kind;
  const thing = <Thing {...props} size={size} sizes={sizes ?? usualSizeOf(spark.kind, size)} />;
  if (size === "hung" || size === "close")
    return <div className={cn("@container wrap-anywhere", className)}>{thing}</div>;
  return (
    <div
      className={cn(
        styles.ground,
        styles[size],
        size === "draft" && styles.feed,
        size === "found" && styles.small,
        className,
      )}
      style={{ "--ground": groundOf(spark) } as React.CSSProperties}
    >
      <div className={cn(styles.object, styles[kind])}>{thing}</div>
    </div>
  );
}

function Thing({ size, turned, ...props }: ObjectProps & { size: ObjectSize; turned?: boolean }) {
  const small = size === "small" || size === "found";
  const hung = size === "hung" || size === "close";
  switch (props.spark.kind) {
    case "movieScript":
      return <Film {...props} small={small} />;
    case "bookPlot":
      return <Book {...props} small={small} />;
    case "artwork":
      return <Artwork {...props} />;
    case "fashion":
      return <Fashion {...props} card={hung} />;
    case "photography":
      return <Photo {...props} print={hung} />;
    case "haiku":
      return <Haiku {...props} hung={hung} />;
    case "quote":
      return <Quote {...props} hung={hung} />;
    case "joke":
      return <Joke {...props} turned={turned} small={small} />;
    case "aphorism":
      return <Aphorism {...props} hung={hung} />;
    case "regular":
      // Off the wall a note is its words, and only its picture is a thing.
      return props.spark.imageUrl && !hung ? <Photo {...props} /> : <Note {...props} small={small} />;
  }
}

/** How wide each kind hangs, on a phone and on a computer. */
const hangs: Record<SparkKind, readonly [phone: string, computer: number]> = {
  movieScript: ["72%", 300],
  bookPlot: ["70%", 320],
  artwork: ["82%", 370],
  photography: ["100%", 520],
  haiku: ["76%", 270],
  joke: ["76%", 340],
  quote: ["92%", 440],
  aphorism: ["80%", 380],
  fashion: ["84%", 370],
  regular: ["94%", 340],
};

/** The width a kind hangs at, for whatever holds it and the words beneath it. */
export function hangStyle(kind: SparkKind) {
  const [phone, computer] = hangs[kind];
  const style = { "--phone": phone, "--computer": `${computer}px` } as React.CSSProperties;
  return { className: styles.hangs, style };
}

/** About how tall each kind stands for its width. */
const shapes: Record<SparkKind, string> = {
  movieScript: "2 / 3",
  bookPlot: "2 / 3",
  artwork: "5 / 6",
  photography: "3 / 2",
  haiku: "10 / 9",
  joke: "1",
  quote: "100 / 52",
  aphorism: "5 / 4",
  fashion: "1",
  regular: "3 / 2",
};

/** The ground a kind stands on, with a plain shape where its object will be. */
export function WaitingObject({ kind, className }: { kind: SparkKind; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(styles.ground, styles.feed, styles.draft, className)}
      style={{ "--ground": groundOf({ kind, body: "" }) } as React.CSSProperties}
    >
      <div className={cn(styles.object, styles[kind])}>
        <div className={cn(styles.waiting, "animate-wait")} style={{ aspectRatio: shapes[kind] }} />
      </div>
    </div>
  );
}
