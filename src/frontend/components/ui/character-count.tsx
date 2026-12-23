import { cn } from "@/lib/utils";

type CharacterCountProps = {
  length: number;
  max: number;
  /** Stay hidden until the text is this long; long fields only need it near the end. */
  showFrom?: number;
  className?: string;
};

/** Amber in the last tenth, red at the limit. Read out a few times on the way there. */
export function CharacterCount({ length, max, showFrom = 0, className }: CharacterCountProps) {
  return (
    <>
      {length >= showFrom && (
        <span
          aria-hidden
          className={cn(
            "font-mono text-xs text-muted tabular-nums",
            length >= max * 0.9 && "text-warn",
            length >= max && "text-danger",
            className,
          )}
        >
          {length.toLocaleString("en-US")} / {max.toLocaleString("en-US")}
        </span>
      )}
      <span aria-live="polite" className="sr-only">
        {charactersLeft(max - length, max)}
      </span>
    </>
  );
}

const worthSaying = [500, 100, 50, 20, 10, 5];

/** The last of a few round numbers passed in the last tenth, so it changes a handful of times, not on every key. */
function charactersLeft(left: number, max: number): string {
  if (left <= 0) return "No characters left";
  const passed = worthSaying.filter((mark) => mark <= max / 10 && left <= mark).at(-1);
  return passed ? `${passed} characters or fewer left` : "";
}
