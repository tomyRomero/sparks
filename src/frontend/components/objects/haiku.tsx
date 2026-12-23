import { printedLines } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import styles from "./haiku.module.css";
import { Picture } from "./picture";
import { Printed } from "./printed";
import { type ObjectProps, skyOf } from "./spark";

/** Three lines on a strip of paper, the middle one stepped in, as large as the longest of them allows. */
export function Haiku({ spark, sizes, eager, fields, hung = false }: ObjectProps & { hung?: boolean }) {
  const lines = fields?.lines ? fields.lines.map((line) => line.value) : printedLines(spark.body);
  const longest = Math.max(...lines.map((line, index) => widthOf(line) + (index === 1 ? 1 : 0)));
  const size = Math.min(6.1, PAPER / longest);
  return (
    <div
      className={cn(styles.strip, styles[skyOf(spark.body)], hung && styles.hung)}
      // While it's written its words have to stay readable, so there a very long line may wrap.
      style={{ "--size": `${fields ? Math.max(3.2, size) : size}cqw` } as React.CSSProperties}
    >
      {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.sky} />}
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

/** The strip's width between its margins (haiku.module.css), in hundredths of the whole. */
const PAPER = 88.4;

const widths: [letters: RegExp, ems: number][] = [
  [/[\s.,;:!'’|ijlI]/, 0.27],
  [/[frst()“”-]/, 0.42],
  [/[mw]/, 0.9],
  [/[MW\u2014\p{Lo}\p{Extended_Pictographic}]/u, 1.04],
  [/[\p{Lu}\d]/u, 0.78],
];

/** About how wide the page's serif sets a line, in ems, so the server sizes it as the browser will. */
function widthOf(line: string): number {
  return [...line].reduce((sum, letter) => sum + (widths.find(([letters]) => letters.test(letter))?.[1] ?? 0.56), 0);
}
