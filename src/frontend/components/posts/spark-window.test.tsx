// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { usePageAddress } from "@/lib/page-address";
import { startAt } from "@/lib/testing/next-page";
import { samplePost, sampleViewer } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Address() {
  const { pathname, params } = usePageAddress();
  return <p>{`On ${pathname}?${params}`}</p>;
}

function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ViewerProvider viewer={sampleViewer} demo={false}>
        <SparkWindowProvider>
          <Address />
          <FeedPost post={post} />
        </SparkWindowProvider>
      </ViewerProvider>
    </QueryClientProvider>,
  );
}

const go = (address: string) => act(() => window.history.pushState(null, "", address));
const window_ = () => screen.queryByRole("dialog");

describe("a spark opened from a list", () => {
  it("stands over the page, which still knows its own address", async () => {
    stubApi({ "GET /posts/7": post, "GET /posts/7/comments": { items: [], nextCursor: null } });
    show();
    const link = screen.getByRole("link", { name: "0 comments" });
    link.focus();
    fireEvent.click(link);
    expect(window_()?.textContent).toContain("The tide keeps its own diary.");
    expect(window.location.pathname + window.location.hash).toBe("/p/7#comments");
    expect(document.title).toBe("Note by Mira Vale · Sparks");
    expect(screen.getByText("On /?sort=top")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(window_()).toBeNull();
    await waitFor(() => expect(window.location.search).toBe("?sort=top"));
    expect(document.activeElement).toBe(link);
  });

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
    expect(window_()).toBeNull();
  });

  it("says so when there's nothing at its address any more", async () => {
    stubApi({});
    show();
    go("/p/8");
    await waitFor(() => expect(window_()?.textContent).toContain("It was deleted, or the link is wrong."));
  });

  it("offers another try when it didn't load", async () => {
    let up = false;
    stubApi({ "GET /posts/8": () => (up ? { ...post, id: 8 } : new Response("{}", { status: 500 })) });
    show();
    go("/p/8");
    expect(await screen.findByText("This spark didn’t load.")).toBeDefined();
    up = true;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(window_()?.textContent).toContain("The tide keeps its own diary."));
  });

  it("leaves a spark's own page alone", () => {
    stubApi({});
    startAt("/p/7", "(spark)");
    show();
    expect(window_()).toBeNull();
  });
});
