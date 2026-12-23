import { useCallback, useSyncExternalStore } from "react";

/** Where the right rail shows (Tailwind's xl). Narrower screens hide it, so what's in it needn't be fetched. */
export const RAIL_SHOWN = "(min-width: 80rem)";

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
