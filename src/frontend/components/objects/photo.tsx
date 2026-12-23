import { pickBy } from "@/lib/text";
import { cn } from "@/lib/utils";
import styles from "./photo.module.css";
import { Picture } from "./picture";
import type { ObjectProps, Spark } from "./spark";

const lights = [
  { sky: "#5a6fa8", glow: "#f0a58c", land: "#2b3352" },
  { sky: "#2f7f9c", glow: "#cfe6dc", land: "#1d4a4f" },
  { sky: "#1c2747", glow: "#7d6fa3", land: "#11172c" },
  { sky: "#d98a4b", glow: "#f6d9a8", land: "#5a3a26" },
];

/** The picture itself, edge to edge; on a wall it's a print with a white border. */
export function Photo({ spark, sizes, eager, print = false }: ObjectProps & { print?: boolean }) {
  const photo = spark.imageUrl ? (
    <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.photo} />
  ) : (
    <Viewfinder spark={spark} />
  );
  return print ? <div className={styles.print}>{photo}</div> : photo;
}

function Viewfinder({ spark }: { spark: Spark }) {
  const { sky, glow, land } = pickBy(spark.body, lights);
  return (
    <div
      className={cn(styles.photo, styles.finder)}
      style={{ "--sky": sky, "--glow": glow, "--land": land } as React.CSSProperties}
    />
  );
}
