"use client";

import { useState } from "react";

type ListStatusProps = {
  /** Tells one filter or search from another; its page address will do. */
  shownFor: string;
  /** The list isn't here yet, or what's on screen is still the last one. */
  loading: boolean;
  count: number;
  hasMore: boolean;
  noun: readonly [one: string, many: string];
  /** The page opened without this list, so its first results are news too. */
  isNew?: boolean;
};

/**
 * Tells a screen reader what a new filter or search found, once it's on
 * screen. The list a page opens with needs no telling: they're reading it.
 */
export function ListStatus({ shownFor, loading, count, hasMore, noun: [one, many], isNew = false }: ListStatusProps) {
  const [told, setTold] = useState({ shownFor: isNew ? null : shownFor, text: "" });
  if (!loading && told.shownFor !== shownFor) {
    const found = count === 0 ? `No ${many} found` : `${count} ${count === 1 ? one : many} found`;
    setTold({ shownFor, text: hasMore ? `${found} so far, with more below` : found });
  }

  return (
    <p role="status" className="sr-only">
      {/* A new element each time, so the same words twice are still news. */}
      {!loading && <span key={told.shownFor}>{told.text}</span>}
    </p>
  );
}
