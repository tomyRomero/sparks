import { pickBy } from "@/lib/text";
import { cn } from "@/lib/utils";
import styles from "./artwork.module.css";
import { Picture } from "./picture";
import type { ObjectProps } from "./spark";

/** What it's painted over, and the two fields on it. */
const palettes = [
  { under: "#1f3d44", fields: ["#d98b3a", "#7fa6a0"] },
  { under: "#5b1e22", fields: ["#c2412f", "#e9c79a"] },
  { under: "#e6dcc6", fields: ["#31566b", "#c98d2b"] },
  { under: "#22264a", fields: ["#6d78b8", "#d9b7a6"] },
];

/** A framed picture behind its mat. */
export function Artwork({ spark, sizes, eager }: ObjectProps) {
  const { under, fields } = pickBy(spark.body, palettes);
  return (
    <div className={styles.frame}>
      <div className={styles.mat}>
        {spark.imageUrl ? (
          <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.canvas} />
        ) : (
          <div className={cn(styles.canvas, styles.fields)} style={{ "--under": under } as React.CSSProperties}>
            {fields.map((color) => (
              <span key={color} style={{ background: color }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
