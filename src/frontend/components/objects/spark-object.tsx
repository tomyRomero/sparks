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
import { groundOf, type ObjectProps } from "./spark";
import styles from "./spark-object.module.css";

/**
 * `small` beside a name, `found` in search results, `draft` beside the composer's form. On a wall, `hung` at its
 * kind's width or `close` in a row of small ones.
 */
export type ObjectSize = "small" | "found" | "feed" | "open" | "draft" | "hung" | "close";

/** The picture's `sizes`. */
const usualSizes: Record<ObjectSize, string> = {
  small: "160px",
  found: "(min-width: 73.75rem) 320px, 112px",
  feed: "(min-width: 47.5rem) 650px, 100vw",
  open: "(min-width: 55rem) 760px, 100vw",
  draft: "(min-width: 35rem) 520px, 100vw",
  hung: "(min-width: 47.5rem) 520px, 100vw",
  close: "(min-width: 47.5rem) 330px, 50vw",
};

/** Kinds that stand on the feed's background rather than fill it (spark-object.module.css). */
const feedSizes: Partial<Record<SparkKind, string>> = {
  movieScript: "(min-width: 37.5rem) 278px, 60vw",
  bookPlot: "(min-width: 37.5rem) 306px, 63vw",
  artwork: "(min-width: 37.5rem) 338px, 64vw",
  joke: "(min-width: 37.5rem) 352px, 68vw",
};

function usualSizeOf(kind: SparkKind, size: ObjectSize): string {
  return (size === "feed" && feedSizes[kind]) || usualSizes[size];
}

type SparkObjectProps = Omit<ObjectProps, "sizes"> & {
  size: ObjectSize;
  /** For an object that's wider than its size usually is. */
  sizes?: string;
  /** Shows the back of a joke. */
  turned?: boolean;
  className?: string;
};

export function SparkObject({ size, sizes, className, ...props }: SparkObjectProps) {
  const { spark } = props;
  const small = size === "small" || size === "found";
  // This small, a note with a picture is its picture.
  const kind = small && spark.kind === "regular" && spark.imageUrl ? "photography" : spark.kind;
  const object = <ObjectOfKind {...props} size={size} sizes={sizes ?? usualSizeOf(spark.kind, size)} />;
  if (size === "hung" || size === "close")
    return <div className={cn("@container wrap-anywhere", className)}>{object}</div>;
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
      <div className={cn(styles.object, styles[kind])}>{object}</div>
    </div>
  );
}

function ObjectOfKind({ size, turned, ...props }: ObjectProps & { size: ObjectSize; turned?: boolean }) {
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
      return <Quote {...props} hung={hung || size === "open"} />;
    case "joke":
      return <Joke {...props} turned={turned} small={small} />;
    case "aphorism":
      return <Aphorism {...props} hung={hung} />;
    case "regular":
      // Off the wall a note is only words, unless it has a picture.
      return props.spark.imageUrl && !hung ? <Photo {...props} /> : <Note {...props} small={small} />;
  }
}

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

export function hangStyle(kind: SparkKind) {
  const [phone, computer] = hangs[kind];
  const style = { "--phone": phone, "--computer": `${computer}px` } as React.CSSProperties;
  return { className: styles.hangs, style };
}

/** Rough aspect ratios, for the shape shown while it loads. */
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
