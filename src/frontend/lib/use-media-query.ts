import { useCallback, useSyncExternalStore } from "react";

/** Tailwind's `wide`: the side menu shows, and a spark's talk stands beside it. */
export const WIDE = "(min-width: 73.75rem)";

/** False on the server and during hydration, then the real answer. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
