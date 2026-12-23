import type { SparkKind } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** Cut out of the shape: whatever is behind the sign shows through. */
const hole = "var(--wall)";

const signs: Record<SparkKind, React.ReactNode> = {
  movieScript: (
    <>
      <path d="M2 7h40v29H2z" />
      <path d="M7 27h24M7 31.5h15" stroke={hole} strokeWidth="2.6" />
    </>
  ),
  bookPlot: (
    <>
      <path d="M12 3h20.5a2 2 0 0 1 2 2v31H12a2.5 2.5 0 0 1-2.5-2.5v-28A2.5 2.5 0 0 1 12 3z" />
      <path d="M14.8 3v33" stroke={hole} strokeWidth="1.8" />
    </>
  ),
  artwork: (
    <>
      <path d="M8 3h28v33H8zm3.6 3.6v25.8h20.8V6.6z" fillRule="evenodd" />
      <path d="M15.5 10.5h13v18h-13z" />
    </>
  ),
  fashion: (
    <>
      <path d="m9 6 2.6 2.4L14.2 6l2.6 2.4L19.4 6 22 8.4 24.6 6l2.6 2.4L29.8 6l2.6 2.4L35 6v5l-2.2 2.5L35 16l-2.2 2.5L35 21l-2.2 2.5L35 26l-2.2 2.5L35 31v5l-2.6-2.4L29.8 36l-2.6-2.4L24.6 36 22 33.6 19.4 36l-2.6-2.4L14.2 36l-2.6-2.4L9 36v-5l2.2-2.5L9 26l2.2-2.5L9 21l2.2-2.5L9 16l2.2-2.5L9 11z" />
      <path d="m14 28 14-15M18 31l13-14M13 21l8-8.5" stroke={hole} strokeWidth="1.5" />
    </>
  ),
  photography: (
    <>
      <path d="M3 9h38v27H3zm2.8 2.8v21.4h32.4V11.8z" fillRule="evenodd" />
      <path d="M9 30l8.5-11 6 7.5 4-4.5L35 30z" />
    </>
  ),
  haiku: (
    <>
      <path d="M13 4h18v32H13z" />
      <path d="M22 0v4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M17 17h8M19.5 22h8M17 27h8" stroke={hole} strokeWidth="1.9" />
    </>
  ),
  quote: (
    <>
      <path d="M6 14h32a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" />
      <path d="M10 22h24M10 28h15" stroke={hole} strokeWidth="2.4" />
    </>
  ),
  joke: (
    <>
      <path d="M10 9h24a3 3 0 0 1 3 3v14l-10 10H10a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z" />
      <path d="M27 36V28.5a2.5 2.5 0 0 1 2.5-2.5H37" fill="none" stroke={hole} strokeWidth="1.9" />
    </>
  ),
  aphorism: (
    <>
      <path d="M10 3h24v33H10z" />
      <path d="M14 10h16M14 17h16M14 24h16M14 31h9" stroke={hole} strokeWidth="3.6" />
    </>
  ),
  regular: (
    <>
      <path d="M3 13h38v23H3z" />
      <path d="M3 18.5h38" stroke={hole} strokeWidth="1.6" />
      <path d="M8 24h22M8 29.5h15" stroke={hole} strokeWidth="1.5" />
    </>
  ),
};

/** A kind as the outline of its object, solid, for choosing one of the ten. */
export function KindSign({ kind, className }: { kind: SparkKind; className?: string }) {
  return (
    <svg viewBox="0 0 44 36" aria-hidden fill="currentColor" className={cn("h-8.25 w-10", className)}>
      {signs[kind]}
    </svg>
  );
}
