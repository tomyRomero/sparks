import { Skeleton } from "@/components/ui/skeleton";

/** Something someone said, on its way. */
export function BubbleSkeleton({ className = "w-56" }: { className?: string }) {
  return (
    <div aria-hidden className="flex animate-appear items-end gap-2">
      <Skeleton className="size-(--talk-face) shrink-0 rounded-full" />
      <Skeleton className={`h-14 max-w-full rounded-bubble ${className}`} />
    </div>
  );
}

/** A comment's own page on its way: what it's on, whose it is, its words, and the talk under it. */
export function OpenCommentSkeleton() {
  return (
    <div aria-hidden className="animate-appear px-gutter md:px-0">
      <div className="flex items-center gap-3 pt-1.5 pb-4.5 wide:pt-0 wide:pb-5.5">
        <Skeleton className="size-14 rounded-xl wide:size-18" />
        <span className="grid gap-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-40" />
        </span>
      </div>
      <div className="grid gap-3.5 wide:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))] wide:gap-0">
        <div className="wide:pr-9">
          <div className="flex items-center gap-2.75">
            <Skeleton className="size-11.5 rounded-full wide:size-12.5" />
            <span className="grid gap-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-24" />
            </span>
          </div>
          <div className="mt-4.5 grid gap-3">
            {["w-full", "w-11/12", "w-2/3"].map((width) => (
              <Skeleton key={width} className={`h-5 wide:h-6 ${width}`} />
            ))}
          </div>
        </div>
        <div className="mt-4 grid content-start gap-4 wide:mt-0 wide:min-h-60 wide:rounded-ground wide:bg-room wide:p-4 wide:[--say:var(--said)] wide:[--talk-face:2.375rem]">
          <BubbleSkeleton />
          <BubbleSkeleton className="w-40" />
        </div>
      </div>
    </div>
  );
}
