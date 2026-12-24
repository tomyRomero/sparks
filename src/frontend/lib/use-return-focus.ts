"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

/** What has the focus and all that's around it. A row in a list is followed by the one next to it. */
function focusTrail(): HTMLElement[] {
  const trail: HTMLElement[] = [];
  for (let at = document.activeElement; at instanceof HTMLElement && at !== document.body; at = at.parentElement) {
    trail.push(at);
    const beside = at.matches("li") && (at.nextElementSibling ?? at.previousElementSibling);
    if (beside instanceof HTMLElement) trail.push(beside);
  }
  return trail;
}

/** If what had the focus is gone (a deleted comment), its row, the next one or the part of the page around it gets it. */
function focusBack([opener, ...around]: HTMLElement[]) {
  // They've already moved on.
  if (document.activeElement && document.activeElement !== document.body) return;
  if (opener?.isConnected) {
    opener.focus();
    if (document.activeElement === opener) return;
  }
  const place = around.find((element) => element.isConnected && element.matches("li, article, section, main"));
  if (!place) return;
  if (!place.hasAttribute("tabindex")) place.tabIndex = -1;
  place.focus({ preventScroll: true });
}

export function useReturnFocus(open: boolean): () => void {
  const trail = useRef<HTMLElement[]>([]);
  // Before paint, ahead of anything inside that takes the focus.
  useLayoutEffect(() => {
    if (open) trail.current = focusTrail();
  }, [open]);
  return useCallback(() => focusBack(trail.current), []);
}

/** For a button that goes together with what it removes. */
export function removeWithFocus(remove: () => void) {
  const trail = focusTrail();
  flushSync(remove);
  focusBack(trail);
}
