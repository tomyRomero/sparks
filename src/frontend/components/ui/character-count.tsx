import { cn } from "@/lib/utils";

type CharacterCountProps = {
  length: number;
  max: number;
  className?: string;
};

/** Shows in the last tenth. */
export function CharacterCount({ length, max, className }: CharacterCountProps) {
  return (
    <>
      {length >= max * 0.9 && (
        <span aria-hidden className={cn("text-fine text-soft tabular-nums", length >= max && "text-like", className)}>
          {length.toLocaleString("en-US")} of {max.toLocaleString("en-US")}
        </span>
      )}
      <span aria-live="polite" className="sr-only">
        {charactersLeft(max - length, max)}
      </span>
    </>
  );
}

const worthSaying = [500, 100, 50, 20, 10, 5];

/** Only round numbers, to be read out a few times and not on every key. */
function charactersLeft(left: number, max: number): string {
  if (left <= 0) return "No characters left";
  const passed = worthSaying.filter((mark) => mark <= max / 10 && left <= mark).at(-1);
  return passed ? `${passed} characters or fewer left` : "";
}
