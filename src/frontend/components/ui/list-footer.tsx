"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Skeleton } from "./skeleton";

type ListFooterProps = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  /** The last page failed to load. */
  failed: boolean;
  fetchNextPage: () => unknown;
  /** What's loading, for screen readers: "Loading more sparks". */
  loadingLabel: string;
  /** Its shape while it loads; two rows of a list unless said otherwise. */
  loading?: React.ReactNode;
};

/** Loads the next page near the end, with a button for whoever can't scroll and another try when it fails. */
export function ListFooter({
  hasNextPage,
  isFetchingNextPage,
  failed,
  fetchNextPage,
  loadingLabel,
  loading = <MoreRows />,
}: ListFooterProps) {
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = sentinel.current;
    if (!element || !hasNextPage || failed) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: "600px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, failed, fetchNextPage]);

  return (
    <div ref={sentinel}>
      {failed ? (
        <div role="alert" className="flex flex-wrap items-center gap-x-4 px-gutter py-2 text-body text-soft md:px-0">
          <p>Couldn&apos;t load more.</p>
          <Button variant="ghost" className="px-0 text-blue" onClick={() => void fetchNextPage()}>
            Try again
          </Button>
        </div>
      ) : isFetchingNextPage ? (
        <>
          <p role="status" className="sr-only">
            {loadingLabel}
          </p>
          {loading}
        </>
      ) : hasNextPage ? (
        // Scrolling here loads the rest; the button is for whoever doesn't scroll.
        <Button variant="ghost" className="mx-gutter px-0 md:mx-0" onClick={() => void fetchNextPage()}>
          Load more
        </Button>
      ) : null}
    </div>
  );
}

/** Two rows of what's coming. */
function MoreRows() {
  return (
    <div aria-hidden className="grid gap-6.5 px-gutter py-3 md:px-0">
      {["w-1/2", "w-2/3"].map((width) => (
        <div key={width} className="flex items-center gap-2.75">
          <Skeleton className="size-11.5 rounded-full" />
          <span className="grid flex-1 gap-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className={cn("h-3", width)} />
          </span>
        </div>
      ))}
    </div>
  );
}
