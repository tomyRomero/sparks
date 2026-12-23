"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * Remembers what had focus when something opened, and returns a function that
 * gives it back once that closes. If what opened it has gone since (a deleted
 * comment), the part of the page around it gets focus, not the top of the page.
 */
export function useReturnFocus(open: boolean): () => void {
  const trail = useRef<HTMLElement[]>([]);

  // Before paint, so ahead of anything inside taking the focus for itself.
  useLayoutEffect(() => {
    if (!open || !(document.activeElement instanceof HTMLElement)) return;
    trail.current = [];
    for (let at: HTMLElement | null = document.activeElement; at && at !== document.body; at = at.parentElement) {
      trail.current.push(at);
    }
  }, [open]);

  return useCallback(() => {
    // They've gone somewhere else already.
    if (document.activeElement && document.activeElement !== document.body) return;
    const [opener, ...around] = trail.current;
    if (opener?.isConnected) {
      opener.focus();
      if (document.activeElement === opener) return;
    }
    const region = around.find((element) => element.isConnected && element.matches("article, section, main"));
    if (!region) return;
    if (!region.hasAttribute("tabindex")) region.tabIndex = -1;
    region.focus({ preventScroll: true });
  }, []);
}
