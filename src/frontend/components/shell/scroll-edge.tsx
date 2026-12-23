"use client";

import { useEffect } from "react";

/** Marks <html> once the page has scrolled, so a sticky head can draw the line under itself. */
export function ScrollEdge() {
  useEffect(() => {
    const mark = () => document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 6);
    mark();
    window.addEventListener("scroll", mark, { passive: true });
    return () => window.removeEventListener("scroll", mark);
  }, []);
  return null;
}
