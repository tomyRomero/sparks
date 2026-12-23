import { cn } from "@/lib/utils";
import styles from "./note.module.css";
import { Picture } from "./picture";
import type { ObjectProps } from "./spark";

/** An index card, for a note that hangs on a wall or stands small beside other things. */
export function Note({ spark, sizes, eager, small = false }: ObjectProps & { small?: boolean }) {
  return (
    <div className={cn(styles.card, small && styles.small, spark.imageUrl && styles.pictured)}>
      {spark.imageUrl && <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.picture} />}
      <p>{spark.body}</p>
    </div>
  );
}
