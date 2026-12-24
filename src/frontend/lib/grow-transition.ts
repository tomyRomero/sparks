import { flushSync } from "react-dom";

const NAME = "spark";

/** Changes the page while one element grows from its old place to its new one, where the browser can. */
export function growTransition(change: () => void, from: HTMLElement | null, to: () => HTMLElement | null) {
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
  // Rejects when the tab is hidden, which is fine.
  transition.ready.catch(() => {});
  void transition.finished.finally(() => after?.style.removeProperty("view-transition-name"));
}
