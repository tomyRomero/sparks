import { printedLines } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import styles from "./haiku.module.css";
import { Picture } from "./picture";
import { Printed } from "./printed";
import { type ObjectProps, skyOf } from "./spark";

/** Three lines on a strip of paper, the middle one stepped in. */
export function Haiku({ spark, sizes, eager, fields, hung = false }: ObjectProps & { hung?: boolean }) {
  const lines = fields?.lines ? fields.lines.map((line) => line.value) : printedLines(spark.body);
  // A line longer than the paper is wide brings all of them down, until it has to wrap.
  const longest = Math.max(...lines.map((line, index) => line.length + (index === 1 ? 2 : 0)));
  const size = Math.max(4, Math.min(6.1, 196 / longest));
  return (
    <div
      className={cn(styles.strip, styles[skyOf(spark.body)], hung && styles.hung)}
      style={{ "--size": `${size}cqw` } as React.CSSProperties}
    >
      {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.sky} />}
      {lines.map((line, index) => (
        <Printed key={index} text={line} field={fields?.lines?.[index]} className={cn(index === 1 && styles.second)} />
      ))}
    </div>
  );
}
