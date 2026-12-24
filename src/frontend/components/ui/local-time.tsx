"use client";

import { useClock } from "@/lib/clock";
import {
  briefAge,
  type Clock,
  clockTime,
  dayLabel,
  fullDate,
  isRecent,
  lastActive,
  lastUsed,
  monthAndYear,
  spokenAge,
  timeAgo,
} from "@/lib/time";
import { cn } from "@/lib/utils";

const formats = {
  /** "5m", then "Sep 12". */
  ago: timeAgo,
  /** "5 minutes ago", "yesterday", then "Sep 12". */
  spoken: spokenAge,
  /** "5 minutes", "Yesterday", then "Sep 12". */
  brief: briefAge,
  /** "Active 5 minutes ago", then "Active on Sep 12". */
  active: lastActive,
  /** "Last used yesterday", then "Last used on Sep 12". */
  used: lastUsed,
  /** "Sep 30, 2026, 4:43 PM". */
  full: fullDate,
  /** "4:43 PM". */
  clock: clockTime,
  /** "Today", "Yesterday", "Monday", then "Sep 12". */
  day: dayLabel,
  /** "September 2026". */
  month: monthAndYear,
} satisfies Record<string, (iso: string, clock: Clock) => string>;

/** These read the same in every zone while a time is recent. */
const ages: ReadonlySet<string> = new Set(["ago", "spoken", "brief", "active", "used"]);

type LocalTimeProps = { at: string; format?: keyof typeof formats; className?: string };

export function LocalTime({ at, format = "ago", className }: LocalTimeProps) {
  const clock = useClock();
  // The server can't know the reader's zone, so its date is invisible and only holds the space.
  const known = clock.local || (ages.has(format) && isRecent(at, clock.now));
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
