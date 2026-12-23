"use client";

import { useClock } from "@/lib/clock";
import { type Clock, clockTime, dayLabel, fullDate, isRecent, lastActive, monthAndYear, timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";

const formats = {
  /** "5m", then "Sep 12". */
  ago: timeAgo,
  /** "Active 5m ago", then "Active on Sep 12". */
  active: lastActive,
  /** "Sep 30, 2026, 4:43 PM". */
  full: fullDate,
  /** "4:43 PM". */
  clock: clockTime,
  /** "Today", "Yesterday", "Monday", then "Sep 12". */
  day: dayLabel,
  /** "September 2026". */
  month: monthAndYear,
} satisfies Record<string, (iso: string, clock: Clock) => string>;

type LocalTimeProps = { at: string; format?: keyof typeof formats; className?: string };

/** Any time or date on the page, in the reader's own zone. */
export function LocalTime({ at, format = "ago", className }: LocalTimeProps) {
  const clock = useClock();
  // The server can't know the reader's zone, so its date holds the space, unseen, until theirs replaces it.
  const known = clock.local || ((format === "ago" || format === "active") && isRecent(at, clock.now));
  return (
    <time
      dateTime={at}
      title={clock.local && format !== "full" ? fullDate(at, clock) : undefined}
      className={cn(!known && "invisible", className) || undefined}
    >
      {formats[format](at, clock)}
    </time>
  );
}
