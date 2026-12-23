import { ListStatus } from "@/components/ui/announce";
import { Empty } from "@/components/ui/empty";
import { ListFooter } from "@/components/ui/list-footer";
import { LoadError } from "@/components/ui/load-error";
import type { CursorPage } from "@/lib/api/types";
import { usePagedList, useShownFor } from "@/lib/queries/use-paged-list";
import { cn } from "@/lib/utils";

type ResultListProps<T> = {
  q: string;
  /** The API path of the list; one search from another. */
  path: string;
  queryKey: readonly unknown[];
  initial: CursorPage<T> | undefined;
  noun: readonly [one: string, many: string];
  /** What to try when nothing was found. */
  hint: string;
  /** Its shape while it loads. */
  loading: React.ReactNode;
  children: (items: T[]) => React.ReactNode;
};

/** What a search found. The last search's results stay, faded, until the next ones are here. */
export function ResultList<T>({ q, path, queryKey, initial, noun, hint, loading, children }: ResultListProps<T>) {
  const { query, items } = usePagedList(path, queryKey, initial);
  const stale = query.isPlaceholderData;
  const shown = useShownFor({ q, hint }, path, stale);
  return (
    <>
      <ListStatus isNew={!initial} shownFor={path} query={query} noun={noun} />
      {query.isPending ? (
        loading
      ) : query.isLoadingError ? (
        <LoadError as="h2" title="The search didn’t load." retry={query.refetch} />
      ) : (
        <div aria-busy={stale} className={cn("transition-opacity", stale && "pointer-events-none opacity-50")}>
          {items.length === 0 ? <Empty line={`Nothing for “${shown.q}”.`} hint={shown.hint} /> : children(items)}
          {/* The old list's next page isn't the new list's. */}
          {!stale && (
            <div className="pt-5.5">
              <ListFooter
                hasNextPage={query.hasNextPage}
                isFetchingNextPage={query.isFetchingNextPage}
                failed={query.isFetchNextPageError}
                fetchNextPage={query.fetchNextPage}
                loadingLabel={`Loading more ${noun[1]}`}
                loading={loading}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
