import { type InfiniteData, QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { CursorPage, Post, Profile } from "@/lib/api/types";
import { mira, pages, samplePost, sampleProfile } from "@/lib/testing/samples";
import { addCachedPost, updateCachedPost } from "./cache";
import { queryKeys } from "./keys";

const wall = queryKeys.profilePosts("mira_vale", "posts");
const pictures = queryKeys.profilePosts("mira_vale", "pictures");
const feed = queryKeys.feed({});

let queryClient: QueryClient;
let leave: (() => void)[] = [];

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
});

afterEach(() => {
  leave.forEach((stop) => stop());
  leave = [];
  queryClient.clear();
});

/** Keeps a query active, as a mounted component would. */
function look(queryKey: readonly unknown[]) {
  const queryFn = () => new Promise(() => {});
  leave.push(new QueryObserver(queryClient, { queryKey, queryFn }).subscribe(() => {}));
}

const ids = (queryKey: readonly unknown[]) =>
  queryClient
    .getQueryData<InfiniteData<CursorPage<Post>>>(queryKey)
    ?.pages.flatMap(({ items }) => items.map((p) => p.id));

it("a change to a cached list leaves it due for a refetch", () => {
  queryClient.setQueryData(feed, pages(samplePost()));
  void queryClient.invalidateQueries({ queryKey: feed, refetchType: "none" });

  updateCachedPost(queryClient, 7, (post) => ({ ...post, likeCount: 9 }));

  const { data, isInvalidated } = queryClient.getQueryState<InfiniteData<CursorPage<Post>>>(feed)!;
  expect(data?.pages[0].items[0].likeCount).toBe(9);
  expect(isInvalidated).toBe(true);
});

describe("a member's new spark", () => {
  const posted = samplePost({ id: 8, imageUrl: "/files/lake.webp" });

  it("is at the top of their wall when they posted it from there", () => {
    queryClient.setQueryData(wall, pages(samplePost()));
    queryClient.setQueryData(pictures, pages());
    look(wall);
    look(pictures);

    addCachedPost(queryClient, posted);
    expect(ids(wall)).toEqual([8, 7]);
    expect(ids(pictures)).toEqual([8]);
  });

  it("isn't among the pictures without one, but counts on their profile", () => {
    const profile = queryKeys.profile("mira_vale");
    queryClient.setQueryData(profile, sampleProfile({ ...mira, postCount: 4 }));
    queryClient.setQueryData(pictures, pages());
    look(pictures);

    addCachedPost(queryClient, { ...posted, imageUrl: null });
    expect(ids(pictures)).toEqual([]);
    expect(queryClient.getQueryData<Profile>(profile)).toMatchObject({ postCount: 5 });
  });
});
