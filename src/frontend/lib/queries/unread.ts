"use client";

import { type QueryKey, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { UnreadCount } from "@/lib/api/types";
import { useHydrated } from "@/lib/use-hydrated";
import { queryKeys } from "./keys";

// Refreshed now and then as a fallback; live events refresh them straight away.
const refetchInterval = 60_000;

/** How much activity is unread, once it's known. */
export function useUnreadActivity(enabled: boolean) {
  return useUnread(queryKeys.unreadActivity, "/activity/unread-count", enabled);
}

/** How many messages are unread, once it's known. */
export function useUnreadMessages(enabled: boolean) {
  return useUnread(queryKeys.unreadMessages, "/conversations/unread-count", enabled);
}

function useUnread(queryKey: QueryKey, path: string, enabled: boolean): number | undefined {
  // Held back while hydrating: a part of the page that hydrates late would
  // otherwise find the count in the cache, where the server drew none.
  const hydrated = useHydrated();
  const { data } = useQuery({ queryKey, queryFn: () => api<UnreadCount>(path), enabled, refetchInterval });
  return hydrated ? data?.count : undefined;
}
