import { printedLines } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import styles from "./haiku.module.css";
import { Picture } from "./picture";
import { Printed } from "./printed";
import { type ObjectProps, skyOf } from "./spark";

export function Haiku({ spark, sizes, eager, fields, hung = false }: ObjectProps & { hung?: boolean }) {
  const lines = fields?.lines ? fields.lines.map((line) => line.value) : printedLines(spark.body);
  const longest = Math.max(...lines.map((line, index) => widthOf(line) + (index === 1 ? 1 : 0)));
  const size = Math.min(6.1, PAPER / longest);
  return (
    <div
      className={cn(styles.strip, styles[skyOf(spark.body)], hung && styles.hung)}
      // While it's being written, a very long line wraps before the words get too small to read.
      style={{ "--size": `${fields ? Math.max(3.2, size) : size}cqw` } as React.CSSProperties}
    >
      <Picture spark={spark} sizes={sizes} eager={eager} className={styles.sky} />
      {lines.map((line, index) => (
        <Printed
          key={index}
          text={line}
          field={fields?.lines?.[index]}
          className={cn(!fields && styles.line, index === 1 && styles.second)}
        />
      ))}
    </div>
  );
}

/** The strip's width between its margins (haiku.module.css), in cqw. */
const PAPER = 88.4;

const widths: [letters: RegExp, ems: number][] = [
  [/[\s.,;:!'’|ijlI]/, 0.27],
  [/[frst()“”-]/, 0.42],
  [/[mw]/, 0.9],
  [/[MW\u2014\p{Lo}\p{Extended_Pictographic}]/u, 1.04],
  [/[\p{Lu}\d]/u, 0.78],
];

/** An estimate in ems, the same on the server and in the browser. */
function widthOf(line: string): number {
  return [...line].reduce((sum, letter) => sum + (widths.find(([letters]) => letters.test(letter))?.[1] ?? 0.56), 0);
}
