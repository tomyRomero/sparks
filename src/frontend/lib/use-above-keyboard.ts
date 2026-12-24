"use client";

import { type RefObject, useEffect } from "react";

/** More than the browser's own bars take. */
const KEYBOARD = 120;

/** An iPhone's keyboard covers the page instead of shrinking it. */
export function useAboveKeyboard(room: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const fit = () => {
      const element = room.current;
      if (!element) return;
      const open = viewport.scale === 1 && window.innerHeight - viewport.height > KEYBOARD;
      element.style.height = open ? `${viewport.height}px` : "";
      // iOS pushed the page up to show the field, which now has room.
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
