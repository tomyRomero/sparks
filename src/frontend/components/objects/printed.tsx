import { Writable } from "@/components/ui/writable";
import { cn } from "@/lib/utils";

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
