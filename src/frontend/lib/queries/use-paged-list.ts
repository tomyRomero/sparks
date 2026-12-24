"use client";

import { keepPreviousData, type QueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api/client";
import type { CursorPage } from "@/lib/api/types";

const nextOf = (last: CursorPage<unknown>) => last.nextCursor;

type PagedListOptions = {
  /** For a page the router restores on Back. `initial` may be old by then, and shows while it's asked for again. */
  keptByRouter?: boolean;
};

/**
 * A paged list in the browser, continuing a server-rendered first page when
 * there is one. When the key changes (a new filter or search), the old list
 * stays on screen, marked as placeholder data, until the new one arrives.
 */
export function usePagedList<T>(
  path: string,
  queryKey: readonly unknown[],
  initial: CursorPage<T> | undefined,
  { keptByRouter = false }: PagedListOptions = {},
) {
  const [openedAt] = useState(() => Date.now());
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => {
      if (pageParam === null) return api<CursorPage<T>>(path);
      return api<CursorPage<T>>(`${path}${path.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(pageParam)}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: nextOf,
    initialData: initial && { pages: [initial], pageParams: [null] },
    initialDataUpdatedAt: keptByRouter ? 0 : openedAt,
    placeholderData: keepPreviousData,
  });
  return { query, items: query.data?.pages.flatMap((page) => page.items) ?? [] };
}

export function prefetchPagedList(queryClient: QueryClient, path: string, queryKey: readonly unknown[]) {
  return queryClient.prefetchInfiniteQuery({
    queryKey,
    queryFn: () => api<CursorPage<unknown>>(path),
    initialPageParam: null as string | null,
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
  fetchNextPage: () => unknown;
};
