import { cn } from "@/lib/utils";

type EmptyProps = {
  /** One short sentence, set the way a plain note is. */
  line: string;
  /** What to do about it, in one more. */
  hint?: string;
  /** At most one button. */
  action?: React.ReactNode;
  as?: "h1" | "h2" | "p";
  className?: string;
};

/** Nothing here: nothing yet, nothing found, or nothing at this address. */
export function Empty({ line, hint, action, as: Line = "p", className }: EmptyProps) {
  return (
    <div className={cn("px-gutter pt-8.5 md:px-0 wide:pt-16", className)}>
      <Line className="max-w-162 text-note text-balance">{line}</Line>
      {hint && <p className="mt-2 max-w-162 text-body text-balance text-soft">{hint}</p>}
      {action && <div className="mt-5 wide:*:h-13.5 wide:*:px-7.5">{action}</div>}
    </div>
  );
}
