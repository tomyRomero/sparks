import { Writable } from "@/components/ui/writable";
import { cn } from "@/lib/utils";

/** Words that can be written where they stand. */
export type Field = Pick<
  React.ComponentProps<typeof Writable>,
  "value" | "label" | "placeholder" | "onChange" | "onEnter" | "oneLine"
>;

type PrintedProps = {
  text: string;
  field?: Field;
  className?: string;
  style?: React.CSSProperties;
};

/** Words on an object, or the place to write them while it's being made. */
export function Printed({ text, field, className, style }: PrintedProps) {
  if (!field) {
    return (
      <p className={className} style={style}>
        {text}
      </p>
    );
  }
  return <Writable {...field} className={cn("before:opacity-80", className)} style={style} />;
}
