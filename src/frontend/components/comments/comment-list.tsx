"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { errorMessage } from "@/lib/api/problem";
import type { Comment, CurrentUser, CursorPage } from "@/lib/api/types";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { CommentItem } from "./comment-item";

type CommentListProps = {
  /** The API path of the list: "/posts/12/comments" or "/comments/40/replies". */
  path: string;
  queryKey: readonly unknown[];
  initial?: CursorPage<Comment>;
  viewer: CurrentUser | null;
  /** How deeply this list is nested under the spark; replies past a limit move to their own page. */
  depth: number;
  empty?: React.ReactNode;
};

export function CommentList({ path, queryKey, initial, viewer, depth, empty }: CommentListProps) {
  const { query, items } = usePagedList<Comment>(path, queryKey, initial);

  // Before the first page arrives. A later failure (the next page) keeps what's shown.
  if (!query.data) {
    return query.isError ? (
      <div className="flex items-center gap-3 py-3 text-sm text-muted">
        <p>{errorMessage(query.error)}</p>
        <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    ) : (
      <div className="py-3">
        <Spinner label="Loading replies" />
      </div>
    );
  }

  // A comment just written can show at the top and again where it belongs.
  const seen = new Set<number>();
  const comments = items.filter((comment) => {
    if (seen.has(comment.id)) return false;
    seen.add(comment.id);
    return true;
  });
  if (comments.length === 0) {
    return empty ?? null;
  }

  return (
    <div>
      <ul>
        {comments.map((comment) => (
          <li key={comment.id}>
            <CommentItem comment={comment} viewer={viewer} depth={depth} />
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <div className="py-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {query.isFetchingNextPage ? "Loading…" : depth === 0 ? "Show more comments" : "Show more replies"}
          </Button>
          {query.isFetchNextPageError && <p className="text-sm text-danger">{errorMessage(query.error)}</p>}
        </div>
      )}
    </div>
  );
}
