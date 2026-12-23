import { flushSync } from "react-dom";

const NAME = "spark";

/**
 * Changes the page with one thing growing from its place now to its place
 * after (`::view-transition-group(spark)`). Without view transitions, or for
 * someone who asked for less motion, the page simply changes.
 */
export function grow(change: () => void, from: HTMLElement | null, to: () => HTMLElement | null) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !("startViewTransition" in document)) {
    change();
    return;
  }
  if (from) from.style.viewTransitionName = NAME;
  let after: HTMLElement | null = null;
  const transition = document.startViewTransition(() => {
    flushSync(change);
    from?.style.removeProperty("view-transition-name");
    after = to();
    if (after) after.style.viewTransitionName = NAME;
  });
  // Skipped when the tab is hidden, which is fine.
  transition.ready.catch(() => {});
  void transition.finished.finally(() => after?.style.removeProperty("view-transition-name"));
}
