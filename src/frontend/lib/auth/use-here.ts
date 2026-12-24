"use client";

import { usePathname, useSearchParams } from "next/navigation";

export function useHere(): string {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** For click handlers, which don't need a render when the query changes. */
export function here(): string {
  return window.location.pathname + window.location.search;
}
