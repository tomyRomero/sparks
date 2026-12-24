"use client";

import { useSyncExternalStore } from "react";
import { forgetKept, keptUnder } from "@/lib/local-storage";

// Kept in this browser only, each member's apart. Storage can be blocked
// (private windows, site data turned off), and then there's no history.
const PREFIX = "sparks:recent-searches:";
const KEEP = 6;

/** No id is a guest's. */
type Viewer = number | undefined;
const keyOf = (viewerId: Viewer) => PREFIX + (viewerId ?? "guest");

const none: string[] = [];
const listeners = new Set<() => void>();
// The parsed list for the stored text. useSyncExternalStore expects the same array until something changes.
let cached: { raw: string | null; list: string[] } = { raw: null, list: none };

function read(viewerId: Viewer): string[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(keyOf(viewerId));
  } catch {
    return none;
  }
  if (raw === cached.raw) return cached.list;

  let list = none;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) list = parsed.filter((item) => typeof item === "string").slice(0, KEEP);
  } catch {
    // Unreadable: start again.
  }
  cached = { raw, list };
  return list;
}

function write(viewerId: Viewer, list: string[]) {
  try {
    window.localStorage.setItem(keyOf(viewerId), JSON.stringify(list));
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab's searches.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The latest searches, newest first; empty on the server. */
export function useRecentSearches(viewerId: Viewer): string[] {
  return useSyncExternalStore(
    subscribe,
    () => read(viewerId),
    () => none,
  );
}

export function rememberSearch(viewerId: Viewer, term: string) {
  const q = term.trim();
  if (!q) return;
  write(viewerId, [q, ...read(viewerId).filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(0, KEEP));
}

export function forgetSearch(viewerId: Viewer, term: string) {
  write(
    viewerId,
    read(viewerId).filter((item) => item !== term),
  );
}

export const forgetSearches = (viewerId: Viewer) => write(viewerId, []);

/** Everyone's in this browser, for signing out. */
export function forgetAllSearches() {
  keptUnder(PREFIX).forEach(forgetKept);
}
