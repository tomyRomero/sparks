import { FeedTabs } from "@/components/home/feed-tabs";
import { FeedSkeleton } from "@/components/posts/post-skeletons";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <PageSkeleton label="Loading">
      <FeedTabs />
      <FeedSkeleton />
    </PageSkeleton>
  );
}
