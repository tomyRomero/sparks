"use client";

import { keepPreviousData, type QueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api/client";

/** A page of any list: by id (most lists) or with an opaque cursor (activity, the inbox, top sparks). */
type Page<T, Cursor> = { items: T[]; nextCursor: Cursor | null };

const nextOf = <Cursor>(last: { nextCursor: Cursor | null }) => last.nextCursor;

type PagedListOptions = {
  /**
   * The router shows a page again on Back just as the server first made it.
   * For a list that's out of date by then: `initial` shows while it's asked for again.
   */
  keptByRouter?: boolean;
};

/**
 * A paged list in the browser, continuing a server-rendered first page when
 * there is one. When the key changes (a new filter or search), the old list
 * stays on screen, marked as placeholder data, until the new one arrives.
 */
export function usePagedList<T, Cursor extends number | string = number>(
  path: string,
  queryKey: readonly unknown[],
  initial: Page<T, Cursor> | undefined,
  { keptByRouter = false }: PagedListOptions = {},
) {
  const [openedAt] = useState(() => Date.now());
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => {
      if (pageParam === null) return api<Page<T, Cursor>>(path);
      const cursor = encodeURIComponent(String(pageParam));
      return api<Page<T, Cursor>>(`${path}${path.includes("?") ? "&" : "?"}cursor=${cursor}`);
    },
    initialPageParam: null as Cursor | null,
    getNextPageParam: nextOf,
    initialData: initial && { pages: [initial], pageParams: [null] },
    initialDataUpdatedAt: keptByRouter ? 0 : openedAt,
    placeholderData: keepPreviousData,
  });
  return { query, items: query.data?.pages.flatMap((page) => page.items) ?? [] };
}

/** Asks for a list's first page before the list is on screen, unless it's known already. */
export function prefetchPagedList(queryClient: QueryClient, path: string, queryKey: readonly unknown[]) {
  return queryClient.prefetchInfiniteQuery({
    queryKey,
    queryFn: () => api<Page<unknown, number | string>>(path),
    initialPageParam: null as number | string | null,
    getNextPageParam: nextOf,
  });
}

/**
 * What the list on screen was loaded for. After a filter changes, the old
 * list stays until the new one arrives, and so must anything describing it,
 * such as its empty message, or the new filter's message would flash up over
 * the old filter's results. `key` tells one filter from another.
 */
export function useShownFor<T>(current: T, key: string, stale: boolean): T {
  const [shown, setShown] = useState({ key, value: current });
  if (!stale && shown.key !== key) setShown({ key, value: current });
  return stale ? shown.value : current;
}

/** What a list needs from its query to page and to show that it's loading. */
export type ListPaging = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  error: unknown;
  fetchNextPage: () => unknown;
};
