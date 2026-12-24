"use client";

import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ComposeLink } from "@/components/compose/compose-link";
import { PostList } from "@/components/posts/post-list";
import { FeedSkeleton } from "@/components/posts/post-skeletons";
import { WhoToFollow } from "@/components/profile/who-to-follow";
import { ListStatus } from "@/components/ui/announce";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { LoadError } from "@/components/ui/load-error";
import type { CursorPage, Post, PostAdded } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { type FeedFilter, feedHref, feedPath, sameFilter } from "@/lib/feed";
import { kindInfo } from "@/lib/kinds";
import { changeCached } from "@/lib/queries/cache";
import { queryKeys } from "@/lib/queries/keys";
import { usePagedList, useShownFor } from "@/lib/queries/use-paged-list";
import { useLive } from "@/lib/realtime/live";
import { showError } from "@/lib/show-error";
import { cn } from "@/lib/utils";
import { useFeedFilter } from "./feed-tabs";

type HomeFeedProps = {
  /** The filter the server rendered `initial` for. */
  initialFilter: FeedFilter;
  initial: CursorPage<Post>;
};

export function HomeFeed({ initialFilter, initial }: HomeFeedProps) {
  const viewer = useViewer();
  // From the URL rather than the props: going Back can land on a URL this
  // page rewrote, with the props of the one it started from.
  const [filter, change] = useFeedFilter();
  const { query, items } = usePagedList(
    feedPath(filter),
    queryKeys.feed(filter),
    sameFilter(filter, initialFilter) ? initial : undefined,
  );

  const href = feedHref(filter);
  const stale = query.isPlaceholderData;
  const listed = useShownFor(filter, href, query.isPending || stale);
  const { waiting, shown, open } = useNewSparks(listed, items);

  const queryClient = useQueryClient();
  const list = useRef<HTMLDivElement>(null);
  async function showNew() {
    window.scrollTo({ top: 0 });
    // Every page still in the list would load again, one after the other.
    changeCached<InfiniteData<CursorPage<Post>>>(queryClient, queryKeys.feed(filter), ({ pages, pageParams }) => ({
      pages: pages.slice(0, 1),
      pageParams: pageParams.slice(0, 1),
    }));
    const { data, error } = await query.refetch();
    if (error) return showError(error);
    open(data!.pages[0].items);
    list.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <ListStatus shownFor={href} query={query} noun={["spark", "sparks"]} />
      {query.isPending ? (
        <FeedSkeleton />
      ) : query.isLoadingError ? (
        <LoadError as="h2" title="These sparks didn’t load." retry={query.refetch} />
      ) : (
        <>
          <div
            role="status"
            className={cn(
              "pointer-events-none sticky top-[calc(var(--spacing-head)+0.75rem)] z-10 flex h-0 justify-center wide:top-3",
              // On a phone it would cover the first name. A member's is in the bar at the top instead. A guest's has no
              // room there, and rests in the space above the first spark.
              viewer
                ? "max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-20 max-md:h-head max-md:items-center max-md:justify-end max-md:pr-16"
                : "max-md:-mt-11.5 max-md:mb-11.5",
            )}
          >
            {waiting > 0 && (
              <Button
                size="sm"
                onClick={showNew}
                className="pointer-events-auto shadow-[0_24px_60px_-16px_rgb(0_0_0/0.2)]"
              >
                {waiting} new {waiting === 1 ? "spark" : "sparks"}
              </Button>
            )}
          </div>
          <div ref={list} tabIndex={-1} className="outline-none">
            <PostList
              posts={shown}
              query={query}
              stale={stale}
              empty={<EmptyFeed filter={listed} signedIn={viewer !== null} onChange={change} />}
            />
          </div>
        </>
      )}
    </>
  );
}

/** Keeps back what others posted since the list was opened, until the reader asks for it. */
function useNewSparks(filter: FeedFilter, posts: Post[]) {
  const viewer = useViewer();
  const live = useLive()?.on;
  const href = feedHref(filter);
  const newest = posts[0]?.id;
  const [opened, setOpened] = useState({ href, newest });
  // With nothing left from before, there's nothing to keep the new ones back from.
  const allNew = posts.length > 0 && posts.every(({ id }) => id > (opened.newest ?? 0));
  if (opened.href !== href || allNew) setOpened({ href, newest });

  const [added, setAdded] = useState<PostAdded[]>([]);
  useEffect(() => live?.("PostAdded", (spark) => setAdded((before) => [...before, spark])), [live]);

  const isNew = (id: number, authorId: number) =>
    filter.sort === "newest" && id > (opened.newest ?? 0) && authorId !== viewer?.id;
  const isListed = ({ kind, hasPicture, toFollowers }: PostAdded) =>
    toFollowers === filter.following &&
    (filter.kinds.length === 0 || filter.kinds.includes(kind)) &&
    (hasPicture || !filter.pictures);
  const waiting = new Set([
    ...posts.filter((post) => isNew(post.id, post.author.id)).map((post) => post.id),
    ...added.filter((spark) => isNew(spark.postId, spark.authorId) && isListed(spark)).map((spark) => spark.postId),
  ]);
  return {
    waiting: waiting.size,
    shown: posts.filter((post) => !waiting.has(post.id)),
    // One deleted since isn't on the page, but mustn't be counted for ever.
    open: (page: Post[]) => setOpened({ href, newest: Math.max(...waiting, ...page.map((post) => post.id)) }),
  };
}

type EmptyFeedProps = {
  filter: FeedFilter;
  signedIn: boolean;
  onChange: (next: Partial<FeedFilter>) => void;
};

function EmptyFeed({ filter, signedIn, onChange }: EmptyFeedProps) {
  if (filter.kinds.length > 0 || filter.pictures) {
    return (
      <Empty
        as="h2"
        line={`No ${wanted(filter)}${filter.sort === "top" ? " this week" : " yet"}.`}
        action={
          <Button variant="secondary" onClick={() => onChange({ kinds: [], pictures: false })}>
            {filter.kinds.length > 0 ? "Show all kinds" : "Show all sparks"}
          </Button>
        }
      />
    );
  }
  if (filter.following) {
    return filter.sort === "top" ? (
      <Empty
        as="h2"
        line="Nothing liked this week."
        action={
          <Button variant="secondary" onClick={() => onChange({ sort: "newest" })}>
            Show the newest
          </Button>
        }
      />
    ) : (
      <>
        <Empty as="h2" line="Nobody to hear from yet." hint="Follow a few people and their sparks show up here." />
        <div className="mt-6.5 px-gutter md:px-0 wide:mt-8">
          <WhoToFollow />
        </div>
      </>
    );
  }
  return (
    <Empty
      as="h2"
      line={filter.sort === "top" ? "Nothing liked this week." : "No sparks yet."}
      action={
        signedIn && (
          <Button asChild>
            <ComposeLink>New spark</ComposeLink>
          </Button>
        )
      }
    />
  );
}

/** "haiku", "films with a picture", "sparks of these kinds". */
function wanted({ kinds, pictures }: FeedFilter) {
  const sparks = kinds.length === 1 ? kindInfo(kinds[0]).plural : kinds.length > 1 ? "sparks of these kinds" : "sparks";
  return pictures ? `${sparks} with a picture` : sparks;
}
