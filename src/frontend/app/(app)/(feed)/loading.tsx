"use client";

import { FeedTabs } from "@/components/home/feed-tabs";
import { Hero, HeroFacesSkeleton } from "@/components/home/hero";
import { HomeTop } from "@/components/home/home-top";
import { StartRow } from "@/components/home/start-row";
import { FeedSkeleton } from "@/components/posts/post-skeletons";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useViewer } from "@/lib/auth/viewer-provider";

export default function HomeLoading() {
  const viewer = useViewer();
  return (
    <PageSkeleton label="Loading">
      <HomeTop />
      {viewer ? (
        <StartRow viewer={viewer} />
      ) : (
        <Hero>
          <HeroFacesSkeleton />
        </Hero>
      )}
      <FeedTabs />
      <FeedSkeleton />
    </PageSkeleton>
  );
}
