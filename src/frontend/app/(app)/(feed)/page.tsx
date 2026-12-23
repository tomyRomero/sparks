import { Suspense } from "react";
import { FeedTabs } from "@/components/home/feed-tabs";
import { HomeFeed } from "@/components/home/home-feed";
import { FeedSkeleton } from "@/components/posts/post-skeletons";
import { serverGet } from "@/lib/api/server";
import type { CursorPage, OpaquePage, Post } from "@/lib/api/types";
import { getViewer } from "@/lib/auth/viewer";
import { type FeedFilter, feedHref, feedPath, readFeedFilter } from "@/lib/feed";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const filter = readFeedFilter(await searchParams, (await getViewer()) !== null);
  // Changes made on the page don't come back here; a link to another
  // filter does, and gets a fresh feed under its own key.
  return (
    <>
      <FeedTabs />
      <Suspense key={feedHref(filter)} fallback={<FeedSkeleton />}>
        <FirstSparks filter={filter} />
      </Suspense>
    </>
  );
}

async function FirstSparks({ filter }: { filter: FeedFilter }) {
  const first = await serverGet<CursorPage<Post> | OpaquePage<Post>>(`/api/v1${feedPath(filter)}`);
  return <HomeFeed initialFilter={filter} initial={first} />;
}
