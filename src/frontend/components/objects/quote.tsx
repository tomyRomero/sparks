import { printed } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { Picture } from "./picture";
import styles from "./quote.module.css";
import type { ObjectProps } from "./spark";

/** Words worth fixing to a wall. */
export function Quote({ spark, sizes, eager, hung = false }: ObjectProps & { hung?: boolean }) {
  const words = printed(spark.body.trim());
  const size = Math.max(3.6, Math.min(8.8, 78 / Math.sqrt(words.length)));
  return (
    <div className={cn(styles.plate, hung && styles.hung)} style={{ "--size": `${size}cqw` } as React.CSSProperties}>
      {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.picture} />}
      <p>{words}</p>
    </div>
  );
}
