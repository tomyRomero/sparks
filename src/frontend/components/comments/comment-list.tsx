"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Comment, CursorPage } from "@/lib/api/types";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { cn } from "@/lib/utils";
import { CommentItem } from "./comment-item";
import { BubbleSkeleton } from "./comment-skeletons";

type CommentListProps = {
  /** The API path of the list: "/posts/12/comments" or "/comments/40/replies". */
  path: string;
  queryKey: readonly unknown[];
  /** The first page, when the server rendered it. */
  initial?: CursorPage<Comment>;
  /** What the reader just said, which may belong on a page further on. */
  said?: Comment[];
  /** Who wrote the spark they're under. */
  authorId?: number;
  /** These answer another comment. */
  answers?: boolean;
  empty?: React.ReactNode;
};

/** Comments, oldest first, as they were said. */
export function CommentList({
  path,
  queryKey,
  initial,
  said = [],
  authorId,
  answers = false,
  empty = null,
}: CommentListProps) {
  const { query, items } = usePagedList<Comment>(path, queryKey, initial);
  const [openedAt] = useState(() => Date.now());
  const noun = answers ? "answers" : "comments";

  // Before the first page arrives. A later failure (the next page) keeps what's shown.
  if (!query.data) {
    return query.isError ? (
      <Failed line={`These ${noun} didn’t load.`} retry={query.refetch} />
    ) : (
      <>
        <p role="status" className="sr-only">
          Loading {noun}
        </p>
        <BubbleSkeleton />
      </>
    );
  }
  if (items.length === 0) return empty;

  // One just written stands at the end of what's loaded, and again where it belongs once that page is.
  const loaded = new Set(items.map(({ id }) => id));
  const shown = query.hasNextPage ? [...items, ...said.filter(({ id }) => !loaded.has(id))] : items;
  const lastAt = new Map(shown.map(({ id }, index) => [id, index]));
  return (
    <>
      <ul className={cn("grid", answers ? "gap-2" : "gap-2.5")}>
        {shown
          .filter(({ id }, index) => lastAt.get(id) === index)
          .map((comment) => (
            <li key={comment.id}>
              <CommentItem
                comment={comment}
                authorId={authorId}
                answer={answers}
                arriving={Date.parse(comment.createdAt) > openedAt}
              />
            </li>
          ))}
      </ul>
      {query.isFetchNextPageError ? (
        <Failed line={`The other ${noun} didn’t load.`} retry={query.fetchNextPage} />
      ) : (
        query.hasNextPage && (
          <Button
            variant="ghost"
            size="sm"
            className="px-0 text-link"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {query.isFetchingNextPage ? "Loading…" : `See more ${noun}`}
          </Button>
        )
      )}
    </>
  );
}

function Failed({ line, retry }: { line: string; retry: () => unknown }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 text-body text-soft">
      <p>{line}</p>
      <Button variant="ghost" className="px-0 text-blue" onClick={() => void retry()}>
        Try again
      </Button>
    </div>
  );
}
