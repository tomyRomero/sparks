"use client";

import { useState } from "react";
import { clothsOf } from "@/lib/image-colors";
import { pickBy } from "@/lib/text";
import styles from "./fashion.module.css";
import { Picture } from "./picture";
import type { ObjectProps } from "./spark";

const samples = [
  ["#f3c437", "#23301f", "#8f8a78", "#e9e2cc"],
  ["#8a6a45", "#d9cdb6", "#2f3d33", "#c2973f"],
  ["#7a2436", "#d8b6a4", "#28324d", "#9aa6ad"],
  ["#2f5d6b", "#e3d7c3", "#c56a3f", "#3a2d2a"],
];

export function Fashion({ spark, sizes, eager, card = false }: ObjectProps & { card?: boolean }) {
  const [matched, setMatched] = useState<string[]>([]);
  const cloths = (colors: (string | undefined)[]) =>
    colors.map((color, index) => (
      <span key={index} className={styles.cloth} style={{ "--cloth": color } as React.CSSProperties} />
    ));

  const board = spark.imageUrl ? (
    <div className={styles.board}>
      <Picture
        spark={spark}
        sizes={sizes}
        eager={eager}
        className={styles.look}
        onLoad={(image) => setMatched(clothsOf(image))}
      />
      <div className={styles.cloths}>{cloths([0, 1, 2, 3].map((index) => matched[index]))}</div>
    </div>
  ) : (
    <div className={styles.samples}>{cloths(pickBy(spark.body, samples))}</div>
  );
  return card ? <div className={styles.card}>{board}</div> : board;
}
