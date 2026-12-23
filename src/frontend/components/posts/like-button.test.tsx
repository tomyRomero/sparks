// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Post } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { refreshPost } from "@/lib/queries/refresh-post";
import { pages, samplePost, sampleViewer } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { LikeButton } from "./like-button";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const feed = queryKeys.feed({});
let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  queryClient.setQueryData(feed, pages(samplePost()));
  queryClient.setQueryData(queryKeys.post(7), samplePost());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function Like({ post }: { post: Post }) {
  return <LikeButton target={{ kind: "post", id: post.id }} liked={post.likedByMe} count={post.likeCount} />;
}

/** The same spark in the feed and on its own page, each reading its own cache entry as the real ones do. */
function show({ signedIn = true } = {}) {
  function Feed() {
    const { data } = useQuery<ReturnType<typeof pages<Post>>>({ queryKey: feed });
    return data!.pages[0].items.map((post) => <Like key={post.id} post={post} />);
  }
  function Page() {
    const { data } = useQuery<Post>({ queryKey: queryKeys.post(7) });
    return <Like post={data!} />;
  }
  render(
    <QueryClientProvider client={queryClient}>
      <ViewerProvider viewer={signedIn ? sampleViewer : null} demo={false}>
        <div data-testid="feed">
          <Feed />
        </div>
        <div data-testid="page">
          <Page />
        </div>
      </ViewerProvider>
    </QueryClientProvider>,
  );
  return {
    inFeed: within(screen.getByTestId("feed")).getByRole("button"),
    onPage: within(screen.getByTestId("page")).getByRole("button"),
  };
}

function expectLike(button: HTMLElement, pressed: boolean, count: number) {
  expect(button.getAttribute("aria-pressed")).toBe(String(pressed));
  expect(button.textContent).toBe(`Like, ${count}${count === 1 ? " like" : " likes"}`);
}

describe("a like", () => {
  it("shows everywhere the spark does, before the API answers", async () => {
    const like = later();
    stubApi({ "PUT /posts/7/like": like.answer });
    const { inFeed, onPage } = show();

    fireEvent.click(inFeed);
    await waitFor(() => expectLike(inFeed, true, 4));
    expectLike(onPage, true, 4);

    // Two more people liked it in the meantime.
    like.give({ liked: true, likeCount: 6 });
    await waitFor(() => expectLike(inFeed, true, 6));
    expectLike(onPage, true, 6);
  });

  it("is taken back everywhere when it fails", async () => {
    const like = later();
    stubApi({ "PUT /posts/7/like": like.answer });
    const { inFeed, onPage } = show();

    fireEvent.click(onPage);
    await waitFor(() => expectLike(inFeed, true, 4));
    like.give(new Response("{}", { status: 500 }));
    await waitFor(() => expectLike(onPage, false, 3));
    expectLike(inFeed, false, 3);
  });

  it("goes out one request at a time, wherever the taps come from", async () => {
    const like = later();
    const calls = stubApi({
      "PUT /posts/7/like": like.answer,
      "DELETE /posts/7/like": { liked: false, likeCount: 3 },
    });
    const { inFeed, onPage } = show();

    fireEvent.click(inFeed);
    await waitFor(() => expectLike(onPage, true, 4));
    fireEvent.click(onPage);
    await waitFor(() => expectLike(inFeed, false, 3));
    expect(calls).toEqual(["PUT /posts/7/like"]);

    like.give({ liked: true, likeCount: 4 });
    await waitFor(() => expect(calls).toEqual(["PUT /posts/7/like", "DELETE /posts/7/like"]));
    await waitFor(() => expectLike(inFeed, false, 3));
    expectLike(onPage, false, 3);
  });

  it("isn't undone by a read of the feed that began before it", async () => {
    const early = later();
    const read = vi
      .fn()
      .mockImplementationOnce(early.answer)
      .mockResolvedValue(pages(samplePost({ likedByMe: true, likeCount: 4 })));
    stubApi({ "PUT /posts/7/like": { liked: true, likeCount: 4 } });
    const { inFeed } = show();
    queryClient.fetchQuery({ queryKey: feed, queryFn: read, staleTime: 0 }).catch(() => {});

    fireEvent.click(inFeed);
    early.give(pages(samplePost()));
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expectLike(inFeed, true, 4);
  });

  it("isn't undone by a live update that was read before it", async () => {
    const early = later();
    stubApi({ "GET /posts/7": early.answer, "PUT /posts/7/like": { liked: true, likeCount: 4 } });
    const { inFeed } = show();

    const refreshed = refreshPost(queryClient, 7);
    fireEvent.click(inFeed);
    await waitFor(() => expectLike(inFeed, true, 4));
    await act(async () => {
      early.give(samplePost({ body: "The tide keeps two diaries.", commentCount: 3 }));
      await refreshed;
    });
    expectLike(inFeed, true, 4);
    expect(queryClient.getQueryData<Post>(queryKeys.post(7))).toMatchObject({ commentCount: 3, likedByMe: true });
  });

  it("puts the member's face first among the likers, and takes it away again", async () => {
    stubApi({
      "PUT /posts/7/like": { liked: true, likeCount: 4 },
      "DELETE /posts/7/like": { liked: false, likeCount: 3 },
    });
    const likers = () => queryClient.getQueryData<Post>(queryKeys.post(7))!.likers.map((liker) => liker.username);
    const { onPage } = show();

    fireEvent.click(onPage);
    await waitFor(() => expect(likers()).toEqual([sampleViewer.username]));
    fireEvent.click(onPage);
    await waitFor(() => expect(likers()).toEqual([]));
  });

  it("follows the cache when something else changes the spark", async () => {
    const { inFeed } = show();
    queryClient.setQueryData(feed, pages(samplePost({ likedByMe: true, likeCount: 9 })));
    await waitFor(() => expectLike(inFeed, true, 9));
  });

  it("sends a guest to sign in and back", () => {
    window.history.replaceState(null, "", "/search?q=tide");
    const calls = stubApi({});
    const { inFeed } = show({ signedIn: false });
    fireEvent.click(inFeed);
    expect(router.push).toHaveBeenCalledWith("/sign-in?next=%2Fsearch%3Fq%3Dtide");
    expect(calls).toEqual([]);
  });
});
