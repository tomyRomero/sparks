import Image from "next/image";
import { sparkTitle } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import styles from "./book.module.css";
import { Picture } from "./picture";
import { Printed } from "./printed";
import { jacketOf, type ObjectProps } from "./spark";

/** A paperback, its jacket the spark's own picture or a drawn chart. */
export function Book({ spark, sizes, eager, fields, small = false }: ObjectProps & { small?: boolean }) {
  const title = fields?.title ? fields.title.value : sparkTitle(spark.kind, spark.body);
  return (
    <div className={cn(styles.room, jacketOf(spark) === "sea" && styles.sea, small && styles.small)}>
      <div className={styles.book}>
        <div className={styles.back} />
        <div className={styles.pages} />
        <div className={styles.cover}>
          {spark.imageUrl ? (
            <Picture src={spark.imageUrl} sizes={sizes} eager={eager} className={styles.art} />
          ) : (
            <span className={cn(styles.art, styles.chart)}>
              <Image src="/jacket.svg" alt="" fill unoptimized loading={eager ? "eager" : "lazy"} />
            </span>
          )}
          <Printed
            text={title}
            field={fields?.title}
            className={styles.title}
            style={{ "--size": `${titleSize(title)}cqw` } as React.CSSProperties}
          />
          <p className={styles.author}>{spark.author.displayName}</p>
        </div>
      </div>
    </div>
  );
}

/** As large as its longest word allows, and smaller again when there are many. */
function titleSize(title: string): number {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  return Math.min(title.length < 40 ? 15 : title.length < 70 ? 11 : 8, 155 / longest);
}
