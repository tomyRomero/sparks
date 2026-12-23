"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Someone this close to the newest message is reading along. */
const NEAR_END = 80;

type Shown = {
  /** The first message loaded. It changes when earlier ones arrive above. */
  oldest: number | undefined;
  /** What stands at the end: the newest message, those on their way, the dots. It changes when that does. */
  end: string;
};

/** Follows a conversation's end while the reader is there, and otherwise keeps their place, whatever arrives above or below. */
export function useChatScroll({ oldest, end }: Shown) {
  const scroller = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  /** From the top of what's on screen down to the end, which earlier messages don't change. */
  const belowTop = useRef(0);
  const [atEnd, setAtEnd] = useState(true);

  function follow(next: boolean) {
    following.current = next;
    setAtEnd(next);
  }

  function toEnd() {
    const element = scroller.current;
    if (element) element.scrollTop = element.scrollHeight;
    follow(true);
  }

  function onScroll() {
    const element = scroller.current;
    if (!element) return;
    belowTop.current = element.scrollHeight - element.scrollTop;
    follow(belowTop.current - element.clientHeight < NEAR_END);
  }

  useLayoutEffect(() => {
    const element = scroller.current;
    if (element && !following.current) element.scrollTop = element.scrollHeight - belowTop.current;
  }, [oldest]);

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    if (following.current) element.scrollTop = element.scrollHeight;
    belowTop.current = element.scrollHeight - element.scrollTop;
  }, [end]);

  // A keyboard opens, the field grows, or the words settle into their own font.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (following.current) element.scrollTop = element.scrollHeight;
    });
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);

  return { scroller, atEnd, toEnd, onScroll };
}
