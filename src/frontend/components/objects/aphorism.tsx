import { printed } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { lockUp } from "@/lib/wood-type";
import styles from "./aphorism.module.css";
import { Picture } from "./picture";
import type { ObjectProps } from "./spark";

/** One line of thought, printed as large as it goes. */
export function Aphorism({ spark, sizes, eager, hung = false }: ObjectProps & { hung?: boolean }) {
  return (
    <div className={cn(styles.block, hung && styles.hung)}>
      {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.picture} />}
      <p>
        {lockUp(printed(spark.body.trim()), { maxSize: 0.36 }).map((line, index) => (
          <span key={index} className={styles.line} style={{ "--fill": line.size } as React.CSSProperties}>
            {line.text}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}
