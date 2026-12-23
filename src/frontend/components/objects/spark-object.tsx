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
import { groundOf, type ObjectProps, type Spark } from "./spark";
import styles from "./spark-object.module.css";

/**
 * How large a spark's object stands: `small` beside its name, in the `feed`,
 * `open` above its words, `standing` as tall as the window beside them, or
 * `hung` on a wall with no ground of its own.
 */
export type ObjectSize = "small" | "feed" | "open" | "standing" | "hung";

/** How wide its picture is at each size, for the browser to choose a file by. */
const sizes: Record<ObjectSize, string> = {
  small: "160px",
  feed: "(min-width: 47.5rem) 650px, 100vw",
  open: "100vw",
  standing: "(min-width: 60rem) 760px, 100vw",
  hung: "(min-width: 47.5rem) 520px, 100vw",
};

type SparkObjectProps = {
  spark: Spark;
  size: ObjectSize;
  /** For a joke: show its back. */
  turned?: boolean;
  /** Load the picture straight away: it's likely the largest thing on screen. */
  eager?: boolean;
  className?: string;
};

/** A spark as the thing it is: a film's poster, a book, a framed picture, a sticky note. */
export function SparkObject({ spark, size, turned, eager, className }: SparkObjectProps) {
  const thing = <Thing spark={spark} size={size} turned={turned} sizes={sizes[size]} eager={eager} />;
  if (size === "hung") {
    const [phone, computer] = hangs[spark.kind];
    return (
      <div
        className={cn(styles.hung, className)}
        style={{ "--phone": phone, "--computer": `${computer}px` } as React.CSSProperties}
      >
        {thing}
      </div>
    );
  }
  return (
    <div
      className={cn(styles.ground, styles[size], size === "standing" && styles.open, className)}
      style={{ "--ground": groundOf(spark) } as React.CSSProperties}
    >
      <div className={cn(styles.object, styles[spark.kind])}>{thing}</div>
    </div>
  );
}

function Thing({ size, turned, ...props }: ObjectProps & { size: ObjectSize; turned?: boolean }) {
  const small = size === "small";
  const hung = size === "hung";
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
      // In a feed and on its own a note is its words, and only its picture is a thing.
      return props.spark.imageUrl && !small && !hung ? <Photo {...props} /> : <Note {...props} small={small} />;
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
