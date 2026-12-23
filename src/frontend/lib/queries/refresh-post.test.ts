import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Post } from "@/lib/api/types";
import { pages, samplePost } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { setFollowing } from "./follows";
import { queryKeys } from "./keys";
import { refreshPost, refreshTalk } from "./refresh-post";

let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  queryClient.setQueryData(queryKeys.post(7), samplePost());
});

afterEach(() => {
  queryClient.clear();
  vi.unstubAllGlobals();
});

const likes = () => queryClient.getQueryData<Post>(queryKeys.post(7))?.likeCount;

it("keeps the newest answer when two come back out of order", async () => {
  const [first, second] = [later(), later()];
  const answers = [first, second];
  stubApi({ "GET /posts/7": () => answers.shift()!.answer() });

  const older = refreshPost(queryClient, 7);
  const newer = refreshPost(queryClient, 7);
  second.give(samplePost({ likeCount: 5 }));
  await newer;
  first.give(samplePost({ likeCount: 4 }));
  await older;

  expect(likes()).toBe(5);
});

it("still takes the earlier answer when the later one fails", async () => {
  const answers = [() => samplePost({ likeCount: 4 }), () => new Response("{}", { status: 500 })];
  stubApi({ "GET /posts/7": () => answers.shift()!() });

  await Promise.all([refreshPost(queryClient, 7), refreshPost(queryClient, 7)]);
  expect(likes()).toBe(4);
});

it("doesn't undo a follow made since it was asked for", async () => {
  const answer = later();
  stubApi({ "GET /posts/7": answer.answer, "PUT /users/mira_vale/follow": { following: true, followerCount: 1 } });
  const refreshed = refreshPost(queryClient, 7);
  await setFollowing(queryClient, "mira_vale", true);
  answer.give(samplePost({ likeCount: 5 }));
  await refreshed;
  expect(queryClient.getQueryData<Post>(queryKeys.post(7))).toMatchObject({
    likeCount: 5,
    author: { followedByMe: true },
  });
});

it("brings the first reply to a comment onto the comment's own page", async () => {
  queryClient.setQueryData(queryKeys.replies(40), pages());
  const load = vi.fn(async () => pages());
  const leave = new QueryObserver(queryClient, { queryKey: queryKeys.replies(40), queryFn: load }).subscribe(() => {});

  refreshTalk(queryClient, 7);
  await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());
  leave();
});
