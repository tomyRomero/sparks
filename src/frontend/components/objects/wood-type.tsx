import type { WoodLine } from "@/lib/wood-type";
import { type Field, Printed } from "./printed";
import styles from "./wood-type.module.css";

type WoodTypeProps = {
  /** The same words as `children`, broken into lines. */
  lines: WoodLine[];
  field?: Field;
  className?: string;
  children: React.ReactNode;
};

/** While they're being written the lines share one size; each fills the width again afterwards. */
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
        // A hair under the full width, to keep a line from breaking where it didn't before.
        style={{ fontSize: `calc(${size * 0.97} * var(--measure, 85.2cqw))` }}
      />
    </div>
  );
}
