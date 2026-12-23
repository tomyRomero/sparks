import type { WoodLine } from "@/lib/wood-type";
import { type Field, Printed } from "./printed";
import styles from "./wood-type.module.css";

type WoodTypeProps = {
  /** The same words as `children`, and how large each line is set. */
  lines: WoodLine[];
  field?: Field;
  className?: string;
  children: React.ReactNode;
};

/**
 * Lines set to the full measure. While they're written they stand in the one
 * size that fits them all, and lock up again once the writer moves on.
 */
export function WoodType({ lines, field, className, children }: WoodTypeProps) {
  if (!field) return <p className={className}>{children}</p>;
  const size = Math.min(...lines.map((line) => line.size));
  return (
    <div className={styles.wood}>
      {field.value && (
        <p aria-hidden className={className}>
          {children}
        </p>
      )}
      <Printed
        text={field.value}
        field={field}
        className={className}
        // A hair less than the measure, so no line breaks where the locked up one didn't.
        style={{ fontSize: `calc(${size * 0.97} * var(--measure, 85.2cqw))` }}
      />
    </div>
  );
}
