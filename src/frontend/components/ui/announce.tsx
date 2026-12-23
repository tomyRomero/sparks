"use client";

import { useState } from "react";

/** What there is to tell about a paged list. `isPlaceholderData`: what's on screen is still the last one. */
type ListQuery = {
  data: { pages: { items: unknown[] }[] } | undefined;
  isPlaceholderData: boolean;
  hasNextPage: boolean;
};

type ListStatusProps = {
  /** Tells one filter or search from another; its page address will do. */
  shownFor: string;
  query: ListQuery;
  noun: readonly [one: string, many: string];
  /** The page opened without this list, so its first results are news too. */
  isNew?: boolean;
};

/**
 * Tells a screen reader what a new filter or search found, once it's on
 * screen. The list a page opens with needs no telling: they're reading it.
 */
export function ListStatus({ shownFor, query, noun: [one, many], isNew = false }: ListStatusProps) {
  const loading = !query.data || query.isPlaceholderData;
  const [told, setTold] = useState({ shownFor: isNew ? null : shownFor, text: "" });
  if (query.data && !loading && told.shownFor !== shownFor) {
    const count = query.data.pages.reduce((sum, page) => sum + page.items.length, 0);
    const found = count === 0 ? `No ${many} found` : `${count} ${count === 1 ? one : many} found`;
    setTold({ shownFor, text: query.hasNextPage ? `${found} so far, with more below` : found });
  }

  return (
    <p role="status" className="sr-only">
      {/* A new element each time, so the same words twice are still news. */}
      {!loading && <span key={told.shownFor}>{told.text}</span>}
    </p>
  );
}
