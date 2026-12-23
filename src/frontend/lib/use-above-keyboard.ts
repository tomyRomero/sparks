"use client";

import { type RefObject, useEffect } from "react";

/** More than a browser's own bars come and go by. */
const KEYBOARD = 120;

/** Keeps something as tall as the screen above an iPhone's keyboard, which covers a page instead of shrinking it. */
export function useAboveKeyboard(room: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const fit = () => {
      const element = room.current;
      if (!element) return;
      const open = viewport.scale === 1 && window.innerHeight - viewport.height > KEYBOARD;
      element.style.height = open ? `${viewport.height}px` : "";
      // The page was pushed up to show the field, which now has room of its own.
      element.style.transform = open ? `translateY(${viewport.offsetTop}px)` : "";
    };
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, [room]);
}
