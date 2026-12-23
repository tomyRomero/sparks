const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

/** When and where a time is read: ages count to `now`, dates fall in `timeZone` (the device's when left out). */
export type Clock = { now: number; timeZone?: string };

const deviceClock = (): Clock => ({ now: Date.now() });

const styles = {
  full: { dateStyle: "medium", timeStyle: "short" },
  clock: { hour: "numeric", minute: "2-digit" },
  weekday: { weekday: "long" },
  month: { month: "long", year: "numeric" },
  date: { month: "short", day: "numeric" },
  dateWithYear: { month: "short", day: "numeric", year: "numeric" },
  calendar: { year: "numeric", month: "2-digit", day: "2-digit" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

// Kept, because making one costs far more than using it and a long feed shows hundreds of times.
const formatters = new Map<string, Intl.DateTimeFormat>();

function format(style: keyof typeof styles, date: Date | string, timeZone: string | undefined): string {
  const key = `${style} ${timeZone}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    // Swedish dates are written year first, so a calendar day comes out as "2026-09-30".
    formatter = new Intl.DateTimeFormat(style === "calendar" ? "sv" : "en", { ...styles[style], timeZone });
    formatters.set(key, formatter);
  }
  return formatter.format(new Date(date));
}

/** Whether a moment is close enough to show as an age, which reads the same in every time zone. */
export function isRecent(iso: string, now: number): boolean {
  return now - Date.parse(iso) < 7 * day;
}

/** "now", "5m", "3h", "2d", then "Sep 12" (with the year if it differs). */
export function timeAgo(iso: string, clock = deviceClock()): string {
  const elapsed = clock.now - Date.parse(iso);
  if (elapsed < minute) return "now";
  if (elapsed < hour) return `${Math.floor(elapsed / minute)}m`;
  if (elapsed < day) return `${Math.floor(elapsed / hour)}h`;
  if (isRecent(iso, clock.now)) return `${Math.floor(elapsed / day)}d`;
  return shortDate(iso, clock);
}

/** The same in words, as a byline says it: "5 minutes ago", "yesterday", "2 days ago", then "Sep 12". */
export function spokenAge(iso: string, clock = deviceClock()): string {
  const elapsed = clock.now - Date.parse(iso);
  if (elapsed < minute) return "just now";
  if (elapsed < hour) return ago(elapsed / minute, "minute");
  if (elapsed < day) return ago(elapsed / hour, "hour");
  if (elapsed < 2 * day) return "yesterday";
  if (isRecent(iso, clock.now)) return ago(elapsed / day, "day");
  return shortDate(iso, clock);
}

/** The same without "ago", for the end of a row: "Now", "5 hours", "Yesterday", "4 days", then "Sep 12". */
export function briefAge(iso: string, clock = deviceClock()): string {
  const age = spokenAge(iso, clock).replace(/^just | ago$/g, "");
  return age[0].toUpperCase() + age.slice(1);
}

function ago(amount: number, unit: string): string {
  const whole = Math.floor(amount);
  return `${whole} ${unit}${whole === 1 ? "" : "s"} ago`;
}

/** "Sep 30, 2026, 4:43 PM". */
export function fullDate(iso: string, { timeZone } = deviceClock()): string {
  return format("full", iso, timeZone);
}

/** When someone was last around: "Active 12 minutes ago", "Active yesterday", "Active on Sep 12". */
export function lastActive(iso: string, clock = deviceClock()): string {
  const age = spokenAge(iso, clock);
  return isRecent(iso, clock.now) ? `Active ${age}` : `Active on ${age}`;
}

/** The calendar day a moment falls on: "2026-09-30". */
function calendarDay(date: Date | string, timeZone: string | undefined): string {
  return format("calendar", date, timeZone);
}

/** Whether two moments fall on the same day, in the reader's time zone. */
export function sameDay(a: string, b: string, timeZone?: string): boolean {
  return calendarDay(a, timeZone) === calendarDay(b, timeZone);
}

/** "Today", "Yesterday", a weekday within the week, then the date. */
export function dayLabel(iso: string, clock = deviceClock()): string {
  const { now, timeZone } = clock;
  const daysBack = (Date.parse(calendarDay(new Date(now), timeZone)) - Date.parse(calendarDay(iso, timeZone))) / day;
  if (daysBack === 0) return "Today";
  if (daysBack === 1) return "Yesterday";
  if (daysBack > 1 && daysBack < 7) return format("weekday", iso, timeZone);
  return shortDate(iso, clock);
}

/** "Sep 12", with the year when it isn't this one. */
function shortDate(iso: string, { now, timeZone }: Clock): string {
  const year = (date: Date | string) => calendarDay(date, timeZone).slice(0, 4);
  return format(year(iso) === year(new Date(now)) ? "date" : "dateWithYear", iso, timeZone);
}

/** The time of day, for a message: "9:02 PM". */
export function clockTime(iso: string, { timeZone } = deviceClock()): string {
  return format("clock", iso, timeZone);
}

/** "March 2026". */
export function monthAndYear(iso: string, { timeZone } = deviceClock()): string {
  return format("month", iso, timeZone);
}
