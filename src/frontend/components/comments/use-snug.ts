"use client";

import { type RefObject, useLayoutEffect } from "react";

/**
 * Narrows every `[data-snug]` bubble in a list to its longest line. Wrapped
 * text keeps the width it had before it wrapped, and CSS has no way to hug it.
 */
export function useSnug(list: RefObject<HTMLElement | null>, words: string) {
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const bubbles = Array.from(element.querySelectorAll<HTMLElement>("[data-snug]"));
    const fit = () => {
      for (const bubble of bubbles) bubble.style.width = "";
      const widths = bubbles.map(longestLine);
      bubbles.forEach((bubble, index) => (bubble.style.width = `${widths[index]}px`));
    };

    fit();
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      fit();
    });
    observer.observe(element);
    // The words are wider or narrower in their own font than in the one before it arrived.
    if (document.fonts.status === "loading") void document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, [list, words]);
}

function longestLine(bubble: HTMLElement): number {
  const { left, width } = bubble.getBoundingClientRect();
  // A bubble that's popping in is drawn smaller than it's laid out.
  const drawn = width / bubble.offsetWidth || 1;
  const walker = document.createTreeWalker(bubble, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let right = left;
  while (walker.nextNode()) {
    range.selectNodeContents(walker.currentNode);
    for (const line of range.getClientRects()) right = Math.max(right, line.right);
  }
  return Math.ceil((right - left) / drawn + parseFloat(getComputedStyle(bubble).paddingRight) + 0.5);
}
