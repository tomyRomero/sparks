import { BubbleSkeleton } from "@/components/comments/comment-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

/** The space between the sparks of a list. */
export const feedStyle = "grid gap-12 wide:gap-18.5";

/** A list's shape while it loads. Nothing shows for the first third of a second: most loads are over by then. */
export function FeedSkeleton() {
  return (
    <div className={`${feedStyle} animate-appear`}>
      <FeedPostSkeleton />
      <FeedPostSkeleton />
    </div>
  );
}

/** One spark of a feed: whose it is, what they said, the thing, and the talk beside it. */
export function FeedPostSkeleton() {
  return (
    <div aria-hidden className="@container/feed px-gutter md:px-0">
      <div className="flex items-center gap-2.75">
        <Skeleton className="size-11.5 rounded-full wide:size-12.5" />
        <div className="grid gap-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-22" />
        </div>
      </div>
      <div className="mt-2.5 flex h-6.25 items-center wide:h-7.25">
        <Skeleton className="h-4.5 w-18/25" />
      </div>
      <div className="mt-3 flex">
        <Skeleton className="h-85.5 flex-1 rounded-ground @feed:h-120 @feed:rounded-r-none" />
        <div className="hidden w-side flex-col rounded-r-ground bg-say/55 px-4 pt-2 pb-4 @feed:flex">
          <Skeleton className="my-3.25 h-3.5 w-24 bg-said" />
          <Skeleton className="mt-2 ml-11.5 h-15.75 w-52 rounded-bubble bg-said" />
          <Skeleton className="mt-2 ml-11.5 h-20.25 w-62 rounded-bubble bg-said" />
          <Skeleton className="mt-auto ml-11.5 h-touch rounded-full bg-said" />
        </div>
      </div>
      <div className="mt-15 grid gap-1.75 @feed:mr-side">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  );
}

/** An open spark on its way, in the frame it will fill. */
export function OpenSparkSkeleton() {
  return (
    <div aria-hidden className="flex flex-1 animate-appear flex-col @feed:min-h-0 @feed:flex-row">
      <div className="flex items-center gap-2.5 px-(--side) py-3 @feed:hidden">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-3.5 w-32" />
      </div>
      <Skeleton className="aspect-square rounded-none @feed:aspect-auto @feed:flex-1" />
      <div className="grid content-start gap-3 px-(--side) pt-5 @feed:w-106">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="mt-1 h-3.5 w-full" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-3/5" />
        <BubbleSkeleton className="mt-4 w-56" />
      </div>
    </div>
  );
}
