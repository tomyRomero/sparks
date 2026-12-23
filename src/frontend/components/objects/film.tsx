import { sparkTitle } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { lockUp, woodWidth } from "@/lib/wood-type";
import styles from "./film.module.css";
import { Picture } from "./picture";
import { type ObjectProps, pick } from "./spark";

/** The hour of the evening a poster without a still is printed in. */
const dusks = ["#12414c", "#5a1f1a", "#1d2f6b", "#3b2a5e"];

/** A printed poster: the still with its title across the foot, or the title alone. */
export function Film({ spark, sizes, eager, small = false }: ObjectProps & { small?: boolean }) {
  const title = sparkTitle(spark.kind, spark.body);
  const credit = <p className={styles.credit}>An idea by {spark.author.displayName}</p>;
  if (spark.imageUrl) {
    return (
      <div className={cn(styles.poster, small && styles.small)}>
        <Picture
          src={spark.imageUrl}
          sizes={sizes}
          eager={eager}
          className={styles.still}
          imageClassName="object-[55%_0]"
        />
        <p className={styles.title} style={{ "--size": `${titleSize(title)}cqw` } as React.CSSProperties}>
          {title}
        </p>
        {credit}
      </div>
    );
  }
  return (
    <div
      className={cn(styles.poster, styles.typeset, small && styles.small)}
      style={{ "--dusk": dusks[pick(title, dusks.length)] } as React.CSSProperties}
    >
      <p className={styles.title}>
        {lockUp(title.toUpperCase(), { maxSize: 0.42, tall: true }).map((line, index) => (
          <span key={index} className={styles.line} style={{ "--fill": line.size } as React.CSSProperties}>
            {line.text}{" "}
          </span>
        ))}
      </p>
      {credit}
    </div>
  );
}

/** Short titles stand large; a long word brings its title down to what the poster is wide. */
function titleSize(title: string): number {
  const byLength = title.length < 16 ? 20.6 : title.length < 30 ? 15.1 : title.length < 60 ? 11.3 : 8;
  const widest = Math.max(...title.toUpperCase().split(/\s+/).map(woodWidth));
  return Math.min(byLength, 88 / widest);
}
