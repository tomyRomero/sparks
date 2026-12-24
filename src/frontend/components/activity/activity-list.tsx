"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useFitBubbles } from "@/components/comments/use-fit-bubbles";
import { ComposeLink } from "@/components/compose/compose-link";
import { ListStatus } from "@/components/ui/announce";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ListFooter } from "@/components/ui/list-footer";
import { LoadError } from "@/components/ui/load-error";
import { activityPath, byRecency, readActivityFilter, recencyLabels } from "@/lib/activity";
import type { ActivityFilter, ActivityItem, CursorPage } from "@/lib/api/types";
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
  initial: CursorPage<ActivityItem>;
  /** When the server rendered the page. Both sides sort items into sections by it. */
  now: string;
  /** Where several new followers lead: the viewer's followers. */
  viewerUsername: string;
};

/** The first list without a filter marks everything read, but new items keep their mark for this visit. */
export function ActivityList({ initialFilter, initial, now, viewerUsername }: ActivityListProps) {
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const [filter, setFilter] = useState(() => readActivityFilter(params));
  const { query, items } = usePagedList(
    activityPath(filter),
    queryKeys.activityList(filter),
    filter === initialFilter ? initial : undefined,
    { keptByRouter: true },
  );

  // The next visit asks again, since these are read by then.
  useEffect(() => () => queryClient.removeQueries({ queryKey: queryKeys.activity }), [queryClient]);

  function change(next: ActivityFilter | undefined) {
    setFilter(next);
    window.history.replaceState(null, "", activityPath(next));
  }

  const stale = query.isPlaceholderData;

  // Marking read goes by time. From a filtered list it would also mark what's left out.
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
  useFitBubbles(list, items.map(rowKey).join());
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
          {!stale && <ListFooter query={query} loadingLabel="Loading earlier activity" />}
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
