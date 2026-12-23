import { Suspense } from "react";
import { FeedTabs } from "@/components/home/feed-tabs";
import { Hero, HeroFaces, HeroFacesSkeleton } from "@/components/home/hero";
import { HomeFeed } from "@/components/home/home-feed";
import { HomeTop } from "@/components/home/home-top";
import { StartRow } from "@/components/home/start-row";
import { FeedSkeleton } from "@/components/posts/post-skeletons";
import { serverGet } from "@/lib/api/server";
import type { CursorPage, OpaquePage, Post } from "@/lib/api/types";
import { getViewer } from "@/lib/auth/viewer";
import { type FeedFilter, feedHref, feedPath, readFeedFilter } from "@/lib/feed";

type FirstPage = CursorPage<Post> | OpaquePage<Post>;

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const viewer = await getViewer();
  const filter = readFeedFilter(await searchParams, viewer !== null);
  const first = serverGet<FirstPage>(`/api/v1${feedPath(filter)}`);

  // Changes made on the page don't come back here; a link to another
  // filter does, and gets a fresh feed under its own key.
  const key = feedHref(filter);
  return (
    <>
      <HomeTop />
      {viewer ? (
        <StartRow viewer={viewer} />
      ) : (
        <Hero>
          <Suspense key={key} fallback={<HeroFacesSkeleton />}>
            <Authors first={first} />
          </Suspense>
        </Hero>
      )}
      <FeedTabs />
      <Suspense key={key} fallback={<FeedSkeleton />}>
        <FirstSparks filter={filter} first={first} />
      </Suspense>
    </>
  );
}

async function FirstSparks({ filter, first }: { filter: FeedFilter; first: Promise<FirstPage> }) {
  return <HomeFeed initialFilter={filter} initial={await first} />;
}

/** The first few people whose sparks are below. */
async function Authors({ first }: { first: Promise<FirstPage> }) {
  const authors = new Map((await first).items.map(({ author }) => [author.id, author]));
  return <HeroFaces people={[...authors.values()].slice(0, 5)} />;
}
