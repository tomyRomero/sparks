"use client";

import { useSyncExternalStore } from "react";

function watch(tell: () => void) {
  window.addEventListener("online", tell);
  window.addEventListener("offline", tell);
  return () => {
    window.removeEventListener("online", tell);
    window.removeEventListener("offline", tell);
  };
}

/** Whether the browser has no network at all. */
export const useOffline = () =>
  useSyncExternalStore(
    watch,
    () => !navigator.onLine,
    () => false,
  );
