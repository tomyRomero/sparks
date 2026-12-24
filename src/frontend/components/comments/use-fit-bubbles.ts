"use client";

import { type RefObject, useLayoutEffect } from "react";

/** Narrows each `[data-fit]` bubble to its longest line, which CSS can't do for wrapped text. */
export function useFitBubbles(list: RefObject<HTMLElement | null>, words: string) {
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const bubbles = Array.from(element.querySelectorAll<HTMLElement>("[data-fit]"));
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
    // The words change width when their font arrives.
    if (document.fonts.status === "loading") void document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, [list, words]);
}

function longestLine(bubble: HTMLElement): number {
  const { left, width } = bubble.getBoundingClientRect();
  // A bubble that's animating in is drawn smaller than it's laid out.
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
