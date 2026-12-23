"use client";

import { useSyncExternalStore } from "react";

function watch(tell: () => void) {
  document.addEventListener("visibilitychange", tell);
  return () => document.removeEventListener("visibilitychange", tell);
}

/** Whether the tab is on screen, not behind another one. */
export function useDocumentVisible() {
  return useSyncExternalStore(
    watch,
    () => document.visibilityState === "visible",
    () => true,
  );
}
