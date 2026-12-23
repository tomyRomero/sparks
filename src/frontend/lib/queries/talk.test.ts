import { type InfiniteData, QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { pages, sampleComment, samplePost, sampleViewer } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { queryKeys } from "./keys";
import { setLiked } from "./likes";
import { addComment, addReply, applyPostChange, editComment } from "./talk";

const mine = sampleComment({ id: 41, body: "Same here.", author: sampleViewer });
let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  queryClient.setQueryData(queryKeys.post(7), samplePost({ commentCount: 1, lastComments: [sampleComment()] }));
  queryClient.setQueryData(queryKeys.thread(7), pages(sampleComment()));
});

afterEach(() => vi.unstubAllGlobals());

const post = () => queryClient.getQueryData<Post>(queryKeys.post(7))!;
const thread = () =>
  queryClient.getQueryData<InfiniteData<CursorPage<Comment>>>(queryKeys.thread(7))!.pages.flatMap(({ items }) => items);
const ids = (comments: { id: number }[]) => comments.map(({ id }) => id);

describe("a new comment", () => {
  it("joins the end of the talk and of the thread, and is counted", async () => {
    stubApi({ "POST /posts/7/comments": mine });
    await addComment(queryClient, 7, mine.body);
    expect(post().commentCount).toBe(2);
    expect(ids(post().lastComments)).toEqual([40, 41]);
    expect(ids(thread())).toEqual([40, 41]);
  });

  it("is counted once when its live update got here first", async () => {
    const answer = later();
    stubApi({ "POST /posts/7/comments": answer.answer });
    const sending = addComment(queryClient, 7, mine.body);
    applyPostChange(queryClient, {
      postId: 7,
      likeCount: 3,
      commentCount: 2,
      likers: [],
      lastComments: [sampleComment(), mine],
    });
    answer.give(mine);
    await sending;
    expect(post().commentCount).toBe(2);
    expect(ids(post().lastComments)).toEqual([40, 41]);
    expect(ids(thread())).toEqual([40, 41]);
  });

  it("counts an answer on the comment it's under too", async () => {
    stubApi({ "POST /comments/40/replies": sampleComment({ id: 42, parentCommentId: 40 }) });
    await addReply(queryClient, sampleComment(), "Which one?");
    expect(thread()[0].replyCount).toBe(1);
    expect(post().commentCount).toBe(2);
  });
});

describe("an edited comment", () => {
  const edited = { ...sampleComment(), body: "Mine keeps a list.", editedAt: "2026-09-30T12:05:00Z" };

  it("changes wherever it's shown, and a wall still knows which spark it's on", async () => {
    stubApi({ "PATCH /comments/40": edited });
    const wall = queryKeys.profileComments("theo_lark");
    const { id, kind, body, imageUrl, author, createdAt } = samplePost();
    const on = { id, kind, body, imageUrl, author, createdAt };
    queryClient.setQueryData(wall, pages({ ...sampleComment(), post: on }));

    await editComment(queryClient, 40, edited.body);
    expect(queryClient.getQueryData(wall)).toEqual(pages({ ...edited, post: on }));
    expect(thread()).toEqual([edited]);
    expect(post().lastComments[0].body).toBe("Mine keeps a list.");
  });

  it("reaches everyone else with the thread open", () => {
    const change = { postId: 7, likeCount: 3, commentCount: 1, likers: [] };
    applyPostChange(queryClient, { ...change, lastComments: [edited] });
    expect(post().lastComments[0].body).toBe("Mine keeps a list.");
    expect(queryClient.getQueryState(queryKeys.thread(7))!.isInvalidated).toBe(true);
  });
});

describe("a live change", () => {
  const change = { postId: 7, likeCount: 9, commentCount: 1, likers: [], lastComments: [sampleComment()] };

  it("shows new likes and leaves the thread alone", () => {
    applyPostChange(queryClient, change);
    expect(post().likeCount).toBe(9);
    expect(queryClient.getQueryState(queryKeys.thread(7))!.isInvalidated).toBe(false);
  });

  it("has the thread load again when someone said something", () => {
    applyPostChange(queryClient, { ...change, commentCount: 2, lastComments: [sampleComment(), mine] });
    expect(queryClient.getQueryState(queryKeys.thread(7))!.isInvalidated).toBe(true);
  });

  it("doesn't take back the viewer's own like while it's on its way", async () => {
    const like = later();
    stubApi({ "PUT /posts/7/like": like.answer });
    const liking = setLiked(queryClient, { kind: "post", id: 7 }, true, sampleViewer);
    applyPostChange(queryClient, { ...change, likeCount: 3 });
    expect(post()).toMatchObject({ likedByMe: true, likeCount: 4 });
    like.give({ liked: true, likeCount: 4 });
    await liking;
  });
});
