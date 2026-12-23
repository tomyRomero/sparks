"use client";

import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import type { Clock } from "@/lib/time";
import { useHydrated } from "@/lib/use-hydrated";

const RenderedAt = createContext(0);

/** Gives the browser the moment the server rendered at, so both work out the same ages at first. */
export function ClockProvider({ renderedAt, children }: { renderedAt: number; children: React.ReactNode }) {
  const [first] = useState(renderedAt);
  return <RenderedAt value={first}>{children}</RenderedAt>;
}

const TICK_MS = 30_000;
const readers = new Set<() => void>();
let now = Date.now();
let ticking: number | undefined;

function tick() {
  now = Date.now();
  readers.forEach((read) => read());
}

/** One timer for every time on the page, running only while there are any. */
function subscribe(read: () => void) {
  if (readers.size === 0) {
    now = Date.now();
    ticking = window.setInterval(tick, TICK_MS);
  }
  readers.add(read);
  return () => {
    readers.delete(read);
    if (readers.size === 0) window.clearInterval(ticking);
  };
}

/**
 * The reader's clock. `local` is false until the page is hydrated: until then
 * it's the server's moment in UTC, which matches the HTML but isn't theirs.
 */
export function useClock(): Clock & { local: boolean } {
  const renderedAt = useContext(RenderedAt);
  const local = useHydrated();
  const moment = useSyncExternalStore(
    subscribe,
    () => now,
    () => renderedAt,
  );
  return useMemo(() => ({ now: moment, timeZone: local ? undefined : "UTC", local }), [moment, local]);
}

/** The reader's time zone, for what doesn't change as time passes: UTC until the page is hydrated, then their own. */
export function useTimeZone(): Clock["timeZone"] {
  return useHydrated() ? undefined : "UTC";
}
