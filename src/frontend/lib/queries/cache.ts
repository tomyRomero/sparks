import type { InfiniteData, Query, QueryClient } from "@tanstack/react-query";
import type { Comment, Member, Post, Profile } from "@/lib/api/types";
import { unfiltered } from "@/lib/feed";
import { queryKeys } from "./keys";

/** One page of a list, by id or with an opaque cursor. */
type Page<T> = { items: T[]; nextCursor: unknown };

/** A cache entry: a paged list, a single page, a plain list (suggestions), or one item on its own page. */
type Cached<T> = InfiniteData<Page<T>> | Page<T> | T[] | T;

function isPages<T>(data: Cached<T>): data is InfiniteData<Page<T>> {
  return typeof data === "object" && data !== null && "pages" in data;
}

function isPage<T>(data: Cached<T>): data is Page<T> {
  return typeof data === "object" && data !== null && "items" in data;
}

/** Changes the items of a list, whichever way it's cached, and leaves an item on its own page to `one`. */
function change<T>(data: Cached<T>, list: (items: T[]) => T[], one: (item: T) => T): Cached<T> {
  if (Array.isArray(data)) return list(data);
  if (isPages(data)) return { ...data, pages: data.pages.map((page) => ({ ...page, items: list(page.items) })) };
  if (isPage(data)) return { ...data, items: list(data.items) };
  return one(data);
}

type Matches<T> = (item: T) => boolean;

/** Changes a cache entry without making it any newer: one that's due to load afresh still is. */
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

/** Every key holding a kind of thing starts the same way, so one update reaches everything that shows it. */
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

/** Whether a cache entry has something in it, for picking which to fetch again. */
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

/** A member as a list shows them, or with their counts on their own profile. */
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

/**
 * Puts a member's new spark at the top of home and of their own wall, if
 * they're on screen. Lists that aren't are dropped, to load afresh with it.
 */
export function addCachedPost(queryClient: QueryClient, post: Post) {
  const { username } = post.author;
  const pictures = Number(post.imageUrl !== null);
  queryClient.removeQueries({ queryKey: queryKeys.posts, type: "inactive" });
  updateCachedPerson(queryClient, username, (person) =>
    "postCount" in person
      ? { ...person, postCount: person.postCount + 1, pictureCount: person.pictureCount + pictures }
      : person,
  );
  const lists = [queryKeys.feed(unfiltered), queryKeys.profilePosts(username, "posts")];
  if (pictures) lists.push(queryKeys.profilePosts(username, "pictures"));
  for (const list of lists) {
    changeCached<InfiniteData<Page<Post>>>(queryClient, list, (data) => {
      const [first, ...rest] = data.pages;
      return { ...data, pages: [{ ...first, items: [post, ...first.items] }, ...rest] };
    });
  }
}

/**
 * Stops reads that are on their way, since they may have been answered
 * before a change that's about to be made. Returns how to start them again,
 * with any that began meanwhile, once it is. A first load goes on until
 * then: there's nothing else to show.
 */
export function holdReads(queryClient: QueryClient, queryKey: readonly unknown[]): () => void {
  const stop = (query: Query) => void query.cancel({ revert: true, silent: true });
  const reading = () => queryClient.getQueryCache().findAll({ queryKey, fetchStatus: "fetching" });
  const isFirst = ({ state }: Query) => state.data === undefined;
  const held = reading();
  held.filter((query) => !isFirst(query)).forEach(stop);
  return () => {
    for (const query of new Set([...held, ...reading()])) {
      // Asking again only joins a first load, so it has to be stopped.
      if (isFirst(query)) stop(query);
      void queryClient.invalidateQueries({ queryKey: query.queryKey, exact: true, refetchType: "all" });
    }
  };
}
