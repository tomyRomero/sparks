import { printed } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { lockUp } from "@/lib/wood-type";
import styles from "./aphorism.module.css";
import { Picture } from "./picture";
import type { ObjectProps } from "./spark";
import { WoodType } from "./wood-type";

const LARGEST = 0.36;

/** One line of thought, printed as large as it goes. */
export function Aphorism({ spark, sizes, eager, fields, hung = false }: ObjectProps & { hung?: boolean }) {
  const words = fields?.text ? fields.text.value || fields.text.placeholder : printed(spark.body.trim());
  const lines = lockUp(words, { maxSize: LARGEST });
  return (
    <div className={cn(styles.block, hung && styles.hung)}>
      {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.picture} />}
      <WoodType field={fields?.text} lines={lines}>
        {lines.map(({ text, size }, index) => (
          <span
            key={index}
            className={cn(styles.line, size < LARGEST && styles.full)}
            style={{ "--fill": size } as React.CSSProperties}
          >
            {text}{" "}
          </span>
        ))}
      </WoodType>
    </div>
  );
}
