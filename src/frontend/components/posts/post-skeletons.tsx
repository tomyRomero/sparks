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
      <Skeleton className="mt-3.5 h-4.5 w-18/25" />
      <div className="mt-3 flex">
        <Skeleton className="h-100 flex-1 rounded-ground @feed:rounded-r-none" />
        <div className="hidden w-side rounded-r-ground bg-room px-4 pt-4.5 @feed:block">
          <Skeleton className="h-11 w-56 rounded-bubble bg-said" />
          <Skeleton className="mt-35 h-11 w-42 rounded-bubble bg-said" />
        </div>
      </div>
      <Skeleton className="mt-3.5 h-12 w-7/10 rounded-bubble @feed:hidden" />
    </div>
  );
}

export function PostDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-[18px] border border-line bg-surface p-4 shadow-card sm:p-6">
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 shrink-0 rounded-full" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-[26px] w-24 rounded-full" />
      </div>
      <div className="grid gap-3">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-3/4" />
      </div>
      <Skeleton className="h-3 w-40" />
      <div className="flex gap-4 border-t border-line pt-3">
        <Skeleton className="h-5 w-10" />
        <Skeleton className="h-5 w-10" />
        <Skeleton className="h-5 w-14" />
      </div>
    </div>
  );
}
