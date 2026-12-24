"use client";

import { useState } from "react";

/** `isPlaceholderData`: the last list is still on screen. */
type ListQuery = {
  data: { pages: { items: unknown[] }[] } | undefined;
  isPlaceholderData: boolean;
  hasNextPage: boolean;
};

type ListStatusProps = {
  /** Tells one filter or search from another; the page's address will do. */
  shownFor: string;
  query: ListQuery;
  noun: readonly [one: string, many: string];
  /** The page opened without this list. Its first results are announced too. */
  isNew?: boolean;
};

/** The list a page opens with isn't announced, since they're reading it. */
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
      {/* A new element each time. Screen readers skip words that haven't changed. */}
      {!loading && <span key={told.shownFor}>{told.text}</span>}
    </p>
  );
}
