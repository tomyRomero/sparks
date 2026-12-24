// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import type { Post } from "@/lib/api/types";
import { usePageAddress } from "@/lib/page-address";
import { startAt } from "@/lib/testing/next-page";
import { sampleComment, samplePost, sampleViewer } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { forgetAllWords } from "@/lib/unsent-words";
import { FeedPost } from "./feed-post";
import { SparkWindowProvider } from "./spark-window";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

const post = samplePost({ likedByMe: true, commentCount: 0 });

beforeEach(() => {
  stubBrowser();
  startAt("/?sort=top");
});
afterEach(() => {
  cleanup();
  forgetAllWords();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Address() {
  const { pathname, params } = usePageAddress();
  return <p>{`On ${pathname}?${params}`}</p>;
}

function show(shown = post) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ViewerProvider viewer={sampleViewer} demo={false}>
        <SparkWindowProvider>
          <Address />
          <FeedPost post={shown} />
        </SparkWindowProvider>
      </ViewerProvider>
    </QueryClientProvider>,
  );
}

const go = (address: string) => act(() => window.history.pushState(null, "", address));
const dialog = () => screen.queryByRole("dialog");

describe("a spark opened from a list", () => {
  it("asks before it closes over words that weren't sent", () => {
    stubApi({ "GET /posts/7": post, "GET /posts/7/comments": { items: [], nextCursor: null } });
    show();
    fireEvent.click(screen.getByRole("link", { name: "0 comments" }));
    const field = screen.getByRole("textbox", { name: "Say something about it" });
    fireEvent.change(field, { target: { value: "Half a thought" } });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("alertdialog", { name: "Discard what you wrote?" })).toBeDefined();
    expect(window.location.pathname).toBe("/p/7");
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(dialog()).toBeNull();
  });

  describe("reopened after Back with something unsent", () => {
    const own = samplePost({ author: sampleViewer, commentCount: 0 });
    const goBack = async () => {
      act(() => window.history.back());
      await waitFor(() => expect(dialog()).toBeNull());
    };
    const openIt = () => fireEvent.click(screen.getByRole("link", { name: "0 comments" }));
    const inWindow = (name: string) => within(dialog()!).queryByRole<HTMLInputElement>("textbox", { name });
    const type = (name: string, words: string) => fireEvent.change(inWindow(name)!, { target: { value: words } });

    it("still has the comment, until it's discarded", async () => {
      stubApi({ "GET /posts/7": own, "GET /posts/7/comments": { items: [], nextCursor: null } });
      show(own);
      openIt();
      type("Say something about it", "Half a thought");
      await goBack();
      openIt();
      expect(inWindow("Say something about it")?.value).toBe("Half a thought");

      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      fireEvent.click(screen.getByRole("button", { name: "Discard" }));
      await waitFor(() => expect(window.location.pathname).toBe("/"));
      openIt();
      expect(inWindow("Say something about it")?.value).toBe("");
    });

    it("still has the edited title", async () => {
      const film: Post = { ...own, kind: "movieScript", body: "Title: The Last Signal\n\nA light." };
      stubApi({ "GET /posts/7": film, "GET /posts/7/comments": { items: [], nextCursor: null } });
      show(film);
      openIt();
      fireEvent.keyDown(within(dialog()!).getByRole("button", { name: "Spark options" }), { key: "Enter" });
      fireEvent.click(await screen.findByRole("menuitem", { name: /Edit/ }));
      await screen.findByRole("textbox", { name: "Title" });
      expect(inWindow("Title")?.value).toBe("The Last Signal");
      type("Title", "The Last Signal, again");
      await goBack();
      openIt();
      expect(inWindow("Title")?.value).toBe("The Last Signal, again");
      expect(inWindow("Edit your spark")?.value).toBe("A light.");
    });

    it("still has the reply to a comment", async () => {
      const comments = { items: [sampleComment()], nextCursor: null };
      stubApi({ "GET /posts/7": own, "GET /posts/7/comments": comments });
      show(own);
      openIt();
      fireEvent.click(await screen.findByRole("button", { name: "Reply" }));
      type("Reply to Theo Lark", "Same here.");
      await goBack();
      openIt();
      await waitFor(() => expect(inWindow("Reply to Theo Lark")?.value).toBe("Same here."));
    });
  });

  it("says when the spark was deleted", async () => {
    stubApi({});
    show();
    go("/p/8");
    await waitFor(() => expect(dialog()?.textContent).toContain("It was deleted, or the link is wrong."));
  });

  it("offers another try when the spark didn't load", async () => {
    let up = false;
    stubApi({ "GET /posts/8": () => (up ? { ...post, id: 8 } : new Response("{}", { status: 500 })) });
    show();
    go("/p/8");
    expect(await screen.findByText("This spark didn’t load.")).toBeDefined();
    up = true;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(dialog()?.textContent).toContain("The tide keeps its own diary."));
  });
});
