"use client";

import { useEffect, useState } from "react";

const WORD_MS = 38;
const MOST_MS = 2000;

const wordsOf = (text: string) => text.match(/\S+\s*/g) ?? [];

/**
 * Shows a new draft's text a word at a time, never longer than two seconds,
 * and all at once for someone who asked for less motion.
 */
export function usePour() {
  const [text, setText] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const words = text === null ? [] : wordsOf(text);
  const pouring = count < words.length;

  const step = Math.max(1, Math.ceil((words.length * WORD_MS) / MOST_MS));
  useEffect(() => {
    if (!pouring) return;
    const timer = window.setInterval(() => setCount((shown) => shown + step), WORD_MS);
    return () => window.clearInterval(timer);
  }, [pouring, step]);

  return {
    /** The words so far; null once they're all there. */
    poured: pouring ? words.slice(0, count).join("").trimEnd() : null,
    pour(next: string) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setText(next);
      setCount(0);
    },
    stop: () => setText(null),
  };
}
