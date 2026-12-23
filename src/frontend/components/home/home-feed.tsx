"use client";

import Link from "next/link";
import { PostList } from "@/components/posts/feed";
import { FeedSkeleton } from "@/components/posts/post-skeletons";
import { WhoToFollow } from "@/components/profile/who-to-follow";
import { ListStatus } from "@/components/ui/announce";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { LoadError } from "@/components/ui/load-error";
import type { CursorPage, OpaquePage, Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { type FeedFilter, feedHref, feedPath, sameFilter } from "@/lib/feed";
import { kindInfo } from "@/lib/kinds";
import { queryKeys } from "@/lib/queries/keys";
import { usePagedList, useShownFor } from "@/lib/queries/use-paged-list";
import { useFeedFilter } from "./feed-tabs";

type HomeFeedProps = {
  /** The filter the server rendered `initial` for. */
  initialFilter: FeedFilter;
  initial: CursorPage<Post> | OpaquePage<Post>;
};

/** The home feed. A new filter swaps the list in place, keeping the old one faded until the new one arrives. */
export function HomeFeed({ initialFilter, initial }: HomeFeedProps) {
  const viewer = useViewer();
  // From the URL rather than the props: going Back can land on a URL this
  // page rewrote, with the props of the one it started from.
  const [filter, change] = useFeedFilter();
  const { query, items } = usePagedList<Post, number | string>(
    feedPath(filter),
    queryKeys.feed(filter),
    sameFilter(filter, initialFilter) ? initial : undefined,
  );

  const href = feedHref(filter);
  const stale = query.isPlaceholderData;
  const listed = useShownFor(filter, href, query.isPending || stale);
  return (
    <>
      <ListStatus
        shownFor={href}
        loading={!query.data || stale}
        count={items.length}
        hasMore={query.hasNextPage}
        noun={["spark", "sparks"]}
      />
      {query.isPending ? (
        <FeedSkeleton />
      ) : query.isLoadingError ? (
        <LoadError as="h2" title="These sparks didn't load." retry={query.refetch} />
      ) : (
        <PostList
          posts={items}
          paging={query}
          stale={stale}
          empty={<NothingHere filter={listed} signedIn={viewer !== null} onChange={change} />}
        />
      )}
    </>
  );
}

type NothingHereProps = {
  filter: FeedFilter;
  signedIn: boolean;
  onChange: (next: Partial<FeedFilter>) => void;
};

/** Why the feed is empty, and the one way out of it. */
function NothingHere({ filter, signedIn, onChange }: NothingHereProps) {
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
            <Link href="/create">New spark</Link>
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
