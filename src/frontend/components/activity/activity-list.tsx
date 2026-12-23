"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSnug } from "@/components/comments/use-snug";
import { ComposeLink } from "@/components/compose/compose-link";
import { ListStatus } from "@/components/ui/announce";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ListFooter } from "@/components/ui/list-footer";
import { LoadError } from "@/components/ui/load-error";
import { activityPath, byRecency, readActivityFilter, recencyLabels } from "@/lib/activity";
import type { ActivityFilter, ActivityItem, OpaquePage } from "@/lib/api/types";
import { markActivityRead } from "@/lib/queries/activity";
import { queryKeys } from "@/lib/queries/keys";
import { usePagedList, useShownFor } from "@/lib/queries/use-paged-list";
import { cn } from "@/lib/utils";
import { ActivityRow } from "./activity-row";
import { ActivitySkeleton } from "./activity-skeleton";
import { ActivityTabs } from "./activity-tabs";

type ActivityListProps = {
  /** The filter the server rendered `initial` for. */
  initialFilter: ActivityFilter | undefined;
  initial: OpaquePage<ActivityItem>;
  /** When the server rendered the page, so both sides put items in the same sections. */
  now: string;
  /** Where several new followers lead: the viewer's followers. */
  viewerUsername: string;
};

/**
 * Activity in sections by age, likes on one thing folded into one row.
 * The first list with no filter marks everything read, but new items keep
 * their mark for this visit.
 */
export function ActivityList({ initialFilter, initial, now, viewerUsername }: ActivityListProps) {
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const [filter, setFilter] = useState(() => readActivityFilter(params));
  const { query, items } = usePagedList<ActivityItem, string>(
    activityPath(filter),
    queryKeys.activityList(filter),
    filter === initialFilter ? initial : undefined,
    { keptByRouter: true },
  );

  // Nothing loaded here is kept for the next visit, by when it's been read.
  useEffect(() => () => queryClient.removeQueries({ queryKey: queryKeys.activity }), [queryClient]);

  function change(next: ActivityFilter | undefined) {
    setFilter(next);
    window.history.replaceState(null, "", activityPath(next));
  }

  const stale = query.isPlaceholderData;

  // Not from a filtered list: the read mark is a moment, so it would take in what the filter leaves out.
  const everything = filter === undefined && !stale && query.isFetchedAfterMount ? query.data : undefined;
  const marked = useRef(false);
  useEffect(() => {
    if (!everything || marked.current) return;
    marked.current = true;
    const newest = everything.pages[0].items[0];
    if (newest?.unread) void markActivityRead(queryClient, newest.at).catch(() => {});
  }, [everything, queryClient]);

  const listed = useShownFor(filter, filter ?? "all", stale);
  const list = useRef<HTMLDivElement>(null);
  useSnug(list, items.map(rowKey).join());
  return (
    <>
      <ActivityTabs filter={filter} onChange={change} />
      <ListStatus shownFor={activityPath(filter)} query={query} noun={["item", "items"]} />
      {query.isPending ? (
        <ActivitySkeleton />
      ) : query.isLoadingError ? (
        <LoadError as="h2" title="Your activity didn’t load." retry={query.refetch} />
      ) : (
        <div
          ref={list}
          aria-busy={stale}
          className={cn("transition-opacity", stale && "pointer-events-none opacity-50")}
        >
          {items.length === 0 && <NoActivity filter={listed} />}
          {byRecency(items, Date.parse(now)).map(({ recency, items: inSection }) => (
            <section key={recency} aria-labelledby={`activity-${recency}`} className="px-gutter md:px-0">
              <h2
                id={`activity-${recency}`}
                className="pt-4.5 pb-1 text-link/[1.4] font-semibold text-soft wide:pt-5 wide:text-label/[1.4]"
              >
                {recencyLabels[recency]}
              </h2>
              <ul>
                {inSection.map((item) => (
                  <li key={rowKey(item)}>
                    <ActivityRow item={item} viewerUsername={viewerUsername} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!stale && (
            <ListFooter
              hasNextPage={query.hasNextPage}
              isFetchingNextPage={query.isFetchingNextPage}
              failed={query.isFetchNextPageError}
              fetchNextPage={query.fetchNextPage}
              loadingLabel="Loading earlier activity"
            />
          )}
        </div>
      )}
    </>
  );
}

const rowKey = ({ kind, commentId, postId, at }: ActivityItem) => `${kind}:${commentId ?? postId ?? at}`;

const noneOfThem: Record<ActivityFilter, string> = {
  likes: "No likes yet.",
  comments: "No comments yet.",
  replies: "No replies yet.",
  follows: "No new followers yet.",
};

function NoActivity({ filter }: { filter: ActivityFilter | undefined }) {
  if (filter) return <Empty line={noneOfThem[filter]} />;
  return (
    <Empty
      line="When someone likes or answers your sparks, it shows up here."
      action={
        <Button asChild>
          <ComposeLink>New spark</ComposeLink>
        </Button>
      }
    />
  );
}
