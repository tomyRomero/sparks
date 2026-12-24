import { cn } from "@/lib/utils";
import styles from "./note.module.css";
import { Picture } from "./picture";
import type { ObjectProps } from "./spark";

export function Note({ spark, sizes, eager, small = false }: ObjectProps & { small?: boolean }) {
  return (
    <div className={cn(styles.card, small && styles.small, spark.imageUrl && styles.pictured)}>
      <Picture spark={spark} sizes={sizes} eager={eager} className={styles.picture} />
      <p>{spark.body}</p>
    </div>
  );
}
