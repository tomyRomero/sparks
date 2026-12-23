"use client";

import { usePathname, useSearchParams } from "next/navigation";

/** This page's path and query, for links that lead to signing in and back. */
export function useHere(): string {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  return query ? `${pathname}?${query}` : pathname;
}

/** The same, for a click handler, which needn't render again whenever the query changes. */
export function here(): string {
  return window.location.pathname + window.location.search;
}
