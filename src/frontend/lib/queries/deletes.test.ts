import { type InfiniteData, QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { pages, sampleComment, samplePost } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { deleteComment, deletePost } from "./deletes";
import { queryKeys } from "./keys";

let queryClient: QueryClient;
let leave: () => void = () => {};

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
});

afterEach(() => {
  leave();
  leave = () => {};
  queryClient.clear();
  vi.unstubAllGlobals();
});

/** Keeps a list on screen, as a mounted component would. */
function look(queryKey: readonly unknown[], queryFn: () => Promise<unknown>) {
  leave = new QueryObserver(queryClient, { queryKey, queryFn }).subscribe(() => {});
}

const ids = <T extends { id: number }>(queryKey: readonly unknown[]) => {
  const data = queryClient.getQueryData<InfiniteData<CursorPage<T>> | CursorPage<T>>(queryKey);
  const items = data && ("pages" in data ? data.pages.flatMap((page) => page.items) : data.items);
  return items?.map((item) => item.id);
};

describe("deletePost", () => {
  it("takes the spark out of every list, on screen or not", async () => {
    const [gone, kept] = [samplePost(), samplePost({ id: 8 })];
    const feed = queryKeys.feed({});
    const wall = queryKeys.profilePosts("mira_vale", "posts");
    const picker = queryKeys.sparkPicker("mira_vale", "posts");
    queryClient.setQueryData(picker, { items: [gone, kept], nextCursor: null });
    queryClient.setQueryData(feed, pages(gone, kept));
    queryClient.setQueryData(wall, pages(kept, gone));
    const calls = stubApi({ "DELETE /posts/7": () => new Response(null, { status: 204 }) });

    await deletePost(queryClient, 7);

    expect(calls).toEqual(["DELETE /posts/7"]);
    for (const list of [picker, feed, wall]) expect(ids(list)).not.toContain(7);
    expect(ids(feed)).toEqual([8]);
  });

  it("takes the comments on it off the member's own page", async () => {
    const own = queryKeys.profileComments("theo_lark");
    queryClient.setQueryData(own, pages(sampleComment(), sampleComment({ id: 41, postId: 8 })));
    stubApi({ "DELETE /posts/7": () => new Response(null, { status: 204 }) });

    await deletePost(queryClient, 7);
    expect(ids<Comment>(own)).toEqual([41]);
  });

  it("changes nothing when the API refuses", async () => {
    queryClient.setQueryData(queryKeys.feed({}), pages(samplePost()));
    stubApi({ "DELETE /posts/7": () => new Response("{}", { status: 500 }) });

    await expect(deletePost(queryClient, 7)).rejects.toThrow();
    expect(ids(queryKeys.feed({}))).toEqual([7]);
  });
});

describe("deleteComment", () => {
  const reply = sampleComment({ id: 41, parentCommentId: 40 });

  it("takes a reply out of its thread and the count above it", async () => {
    queryClient.setQueryData(queryKeys.thread(7), pages(sampleComment({ replyCount: 2 })));
    queryClient.setQueryData(queryKeys.replies(40), pages(reply, sampleComment({ id: 42, parentCommentId: 40 })));
    queryClient.setQueryData(queryKeys.profileComments("theo_lark"), pages(reply));
    stubApi({ "DELETE /comments/41": () => new Response(null, { status: 204 }) });

    await deleteComment(queryClient, reply);

    expect(ids(queryKeys.replies(40))).toEqual([42]);
    expect(ids(queryKeys.profileComments("theo_lark"))).toEqual([]);
    const thread = queryClient.getQueryData<InfiniteData<CursorPage<Comment>>>(queryKeys.thread(7));
    expect(thread?.pages[0].items[0].replyCount).toBe(1);
  });

  it("has the replies further beneath it load afresh", async () => {
    // A reply to reply 41, on that reply's own page.
    const deeper = queryKeys.replies(41);
    queryClient.setQueryData(deeper, pages(sampleComment({ id: 43, parentCommentId: 41 })));
    stubApi({ "DELETE /comments/40": () => new Response(null, { status: 204 }) });

    await deleteComment(queryClient, sampleComment());
    expect(queryClient.getQueryState(deeper)?.isInvalidated).toBe(true);
  });

  it("stops quoting it under the spark, and asks for the spark's true count", async () => {
    const comment = sampleComment();
    const quoted = samplePost({ lastComments: [{ id: 40, body: comment.body, author: comment.author }] });
    queryClient.setQueryData(queryKeys.feed({}), pages(quoted));
    queryClient.setQueryData(queryKeys.post(7), quoted);
    // The replies beneath it went too, which only the API can count.
    look(queryKeys.post(7), async () => samplePost({ commentCount: 0 }));
    stubApi({ "DELETE /comments/40": () => new Response(null, { status: 204 }) });

    await deleteComment(queryClient, comment);

    const feed = queryClient.getQueryData<InfiniteData<CursorPage<Post>>>(queryKeys.feed({}));
    expect(feed?.pages[0].items[0].lastComments).toEqual([]);
    await vi.waitFor(() => expect(queryClient.getQueryData<Post>(queryKeys.post(7))?.commentCount).toBe(0));
  });
});
