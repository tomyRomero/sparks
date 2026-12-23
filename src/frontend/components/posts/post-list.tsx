"use client";

import { ListFooter } from "@/components/ui/list-footer";
import type { Post } from "@/lib/api/types";
import { earlyPicture } from "@/lib/feed";
import type { ListPaging } from "@/lib/queries/use-paged-list";
import { cn } from "@/lib/utils";
import { FeedPost } from "./feed-post";
import { FeedPostSkeleton, feedStyle } from "./post-skeletons";

type PostListProps = {
  posts: Post[];
  paging: ListPaging;
  empty: React.ReactNode;
  /** These are the last filter's results, shown faded while the new ones load. */
  stale?: boolean;
};

export function PostList({ posts, paging, empty, stale = false }: PostListProps) {
  const fade = cn("transition-opacity duration-200", stale && "pointer-events-none opacity-50");
  if (posts.length === 0) return <div className={fade}>{empty}</div>;

  const early = earlyPicture(posts);
  return (
    <div aria-busy={stale} className={fade}>
      <ul className={feedStyle}>
        {posts.map((post) => (
          <li key={post.id}>
            <FeedPost post={post} eager={post.id === early} />
          </li>
        ))}
      </ul>
      {/* The old list's next page isn't the new list's. */}
      {!stale && (
        <div className="pt-12 wide:pt-18.5">
          <ListFooter
            hasNextPage={paging.hasNextPage}
            isFetchingNextPage={paging.isFetchingNextPage}
            failed={paging.isFetchNextPageError}
            fetchNextPage={paging.fetchNextPage}
            loadingLabel="Loading more sparks"
            loading={<FeedPostSkeleton />}
          />
        </div>
      )}
    </div>
  );
}
