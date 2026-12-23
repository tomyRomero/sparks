import { printed, splitSpark } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import styles from "./joke.module.css";
import { Picture } from "./picture";
import { Printed } from "./printed";
import type { ObjectProps } from "./spark";

type JokeProps = ObjectProps & {
  turned?: boolean;
  small?: boolean;
};

/** The setup on a sticky note, with the answer on its back. */
export function Joke({ spark, sizes, eager, fields, turned = false, small = false }: JokeProps) {
  const { text, punchline } = splitSpark(spark.kind, spark.body);
  const front = fields?.text ? fields.text.value || fields.text.placeholder : printed(text);
  const back = fields?.punchline
    ? fields.punchline.value || fields.punchline.placeholder
    : punchline && printed(punchline);
  // A picture takes the top half of the note, so its words get half the room.
  const room = spark.imageUrl ? 0.62 : 1;
  return (
    <div
      className={cn(styles.note, back && styles.folded, turned && styles.turned, small && styles.small)}
      style={{ "--size": `${sizeFor(front) * room}cqw` } as React.CSSProperties}
    >
      <div className={styles.leaf}>
        <div className={cn(styles.side, styles.front)}>
          {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.picture} />}
          <Printed text={front} field={fields?.text} />
          {back && !fields && <span className={styles.hint}>Turn it over</span>}
        </div>
        {back && (
          <div
            className={cn(styles.side, styles.back)}
            style={{ "--size": `${sizeFor(back)}cqw` } as React.CSSProperties}
          >
            <Printed text={back} field={fields?.punchline} />
          </div>
        )}
      </div>
    </div>
  );
}

/** What fills the note without running off it. */
function sizeFor({ length }: string): number {
  return Math.max(3.4, Math.min(11.6, 88 / Math.sqrt(length)));
}
