import type { InfiniteData, Query, QueryClient } from "@tanstack/react-query";
import type { Comment, CursorPage, Member, Post, Profile } from "@/lib/api/types";
import { unfiltered } from "@/lib/feed";
import { queryKeys } from "./keys";

/** A paged list, a single page, a plain list, or one item on its own page. */
type Cached<T> = InfiniteData<CursorPage<T>> | CursorPage<T> | T[] | T;

function isPages<T>(data: Cached<T>): data is InfiniteData<CursorPage<T>> {
  return typeof data === "object" && data !== null && "pages" in data;
}

function isPage<T>(data: Cached<T>): data is CursorPage<T> {
  return typeof data === "object" && data !== null && "items" in data;
}

/** Applies `list` to a cached list, or `one` to a single item. */
function change<T>(data: Cached<T>, list: (items: T[]) => T[], one: (item: T) => T): Cached<T> {
  if (Array.isArray(data)) return list(data);
  if (isPages(data)) return { ...data, pages: data.pages.map((page) => ({ ...page, items: list(page.items) })) };
  if (isPage(data)) return { ...data, items: list(data.items) };
  return one(data);
}

type Matches<T> = (item: T) => boolean;

/** Keeps the entry's age. One that's due to load afresh still is. */
export function changeCached<T>(queryClient: QueryClient, queryKey: readonly unknown[], change: (data: T) => T) {
  const state = queryClient.getQueryState<T>(queryKey);
  if (state?.data === undefined) return;
  queryClient.setQueryData(queryKey, change(state.data), { updatedAt: state.dataUpdatedAt });
  if (state.isInvalidated) void queryClient.invalidateQueries({ queryKey, exact: true, refetchType: "none" });
}

function changeWhere<T>(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  matches: Matches<T>,
  update: (data: Cached<T>) => Cached<T>,
) {
  const holding = queryClient.getQueryCache().findAll({ queryKey, predicate: (query) => holds(query, matches) });
  for (const query of holding) changeCached(queryClient, query.queryKey, update);
}

/** Reaches everything that shows it, since keys for one kind of thing start the same way. */
function updateEverywhere<T>(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  matches: Matches<T>,
  update: (item: T) => T,
) {
  const one = (item: T) => (matches(item) ? update(item) : item);
  changeWhere<T>(queryClient, queryKey, matches, (data) => change(data, (items) => items.map(one), one));
}

function dropEverywhere<T>(queryClient: QueryClient, queryKey: readonly unknown[], matches: Matches<T>) {
  const keep = (items: T[]) => items.filter((item) => !matches(item));
  changeWhere<T>(queryClient, queryKey, matches, (data) => change(data, keep, (item) => item));
}

export function holds<T>(query: Query, matches: Matches<T>): boolean {
  const data = query.state.data as Cached<T> | undefined;
  if (data === undefined) return false;
  let found = false;
  const look = (item: T) => {
    found ||= matches(item);
    return item;
  };
  change(data, (items) => items.map(look), look);
  return found;
}

export function updateCachedPosts(queryClient: QueryClient, matches: Matches<Post>, update: (post: Post) => Post) {
  updateEverywhere(queryClient, queryKeys.posts, matches, update);
}

export function updateCachedPost(queryClient: QueryClient, id: number, update: (post: Post) => Post) {
  updateCachedPosts(queryClient, (post) => post.id === id, update);
}

export function updateCachedComment(queryClient: QueryClient, id: number, update: (comment: Comment) => Comment) {
  updateEverywhere<Comment>(queryClient, queryKeys.comments, (comment) => comment.id === id, update);
}

export function updateCachedPerson(
  queryClient: QueryClient,
  username: string,
  update: <P extends Member | Profile>(person: P) => P,
) {
  updateEverywhere<Member | Profile>(queryClient, queryKeys.people, (person) => person.username === username, update);
}

export function dropCachedPost(queryClient: QueryClient, id: number) {
  dropEverywhere<Post>(queryClient, queryKeys.posts, (post) => post.id === id);
}

export function dropCachedComments(queryClient: QueryClient, matches: Matches<Comment>) {
  dropEverywhere<Comment>(queryClient, queryKeys.comments, matches);
}

/** Adds to the lists on screen. The rest are dropped, to load afresh. */
export function addCachedPost(queryClient: QueryClient, post: Post) {
  const { username } = post.author;
  queryClient.removeQueries({ queryKey: queryKeys.posts, type: "inactive" });
  updateCachedPerson(queryClient, username, (person) =>
    "postCount" in person ? { ...person, postCount: person.postCount + 1 } : person,
  );
  const lists = [queryKeys.feed(unfiltered), queryKeys.profilePosts(username, "posts")];
  if (post.imageUrl !== null) lists.push(queryKeys.profilePosts(username, "pictures"));
  for (const list of lists) {
    changeCached<InfiniteData<CursorPage<Post>>>(queryClient, list, (data) => {
      const [first, ...rest] = data.pages;
      return { ...data, pages: [{ ...first, items: [post, ...first.items] }, ...rest] };
    });
  }
}

/** Stops reads that could bring back old data during a save, except first loads. Returns how to start them again. */
export function holdReads(queryClient: QueryClient, queryKey: readonly unknown[]): () => void {
  const stop = (query: Query) => void query.cancel({ revert: true, silent: true });
  const reading = () => queryClient.getQueryCache().findAll({ queryKey, fetchStatus: "fetching" });
  const isFirst = ({ state }: Query) => state.data === undefined;
  const held = reading();
  held.filter((query) => !isFirst(query)).forEach(stop);
  return () => {
    for (const query of new Set([...held, ...reading()])) {
      // A refetch would only join a first load still under way. Stop that one first.
      if (isFirst(query)) stop(query);
      void queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true, refetchType: "all" });
    }
  };
}
