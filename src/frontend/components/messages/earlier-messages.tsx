"use client";

import { type RefObject, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { ListPaging } from "@/lib/queries/use-paged-list";

type EarlierMessagesProps = {
  query: ListPaging;
  /** What the messages scroll in. */
  within: RefObject<HTMLElement | null>;
};

/** Loads what came before as the reader nears it. The button is for whoever doesn't scroll, and for when it fails. */
export function EarlierMessages({ query, within }: EarlierMessagesProps) {
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = button.current;
    if (!element || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && void fetchNextPage(), {
      root: within.current,
      rootMargin: "400px 0px 0px 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, within]);

  if (!hasNextPage) return null;
  const failed = "Earlier messages didn’t load";
  return (
    <>
      <p role="status" className="sr-only">
        {isFetchNextPageError ? failed : isFetchingNextPage && "Loading earlier messages"}
      </p>
      <Button
        ref={button}
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => void fetchNextPage()}
        aria-busy={isFetchingNextPage}
        className="my-2 self-center"
      >
        {isFetchNextPageError ? `${failed}. Try again` : "Earlier messages"}
      </Button>
    </>
  );
}
