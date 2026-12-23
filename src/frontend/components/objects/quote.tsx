import { printed } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { Picture } from "./picture";
import { Printed } from "./printed";
import styles from "./quote.module.css";
import type { ObjectProps } from "./spark";

/** An enamel sign, its words set smaller the more there are. */
export function Quote({ spark, sizes, eager, fields, hung = false }: ObjectProps & { hung?: boolean }) {
  const words = fields?.text ? fields.text.value : printed(spark.body.trim());
  const size = Math.max(3.6, Math.min(8.8, 78 / Math.sqrt(words.length || 40)));
  return (
    <div className={cn(styles.plate, hung && styles.hung)} style={{ "--size": `${size}cqw` } as React.CSSProperties}>
      {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.picture} />}
      <Printed text={words} field={fields?.text} />
    </div>
  );
}
