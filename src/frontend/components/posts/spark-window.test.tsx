// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type Link from "next/link";
import { useSyncExternalStore } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { usePageAddress } from "@/lib/page-address";
import { samplePost, sampleViewer } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { FeedPost } from "./feed-post";
import { SparkWindowProvider } from "./spark-window";

/** Next's hooks follow the address bar, whoever changed it; the layout is whichever page really loaded. */
const next = vi.hoisted(() => ({ layout: "(main)" }));
const moved = "test:moved";
const subscribe = (tell: () => void) => {
  window.addEventListener(moved, tell);
  window.addEventListener("popstate", tell);
  return () => {
    window.removeEventListener(moved, tell);
    window.removeEventListener("popstate", tell);
  };
};
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => useSyncExternalStore(subscribe, () => window.location.pathname),
  useSearchParams: () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search)),
  useSelectedLayoutSegments: () => [next.layout],
}));
// The real one navigates only inside Next's own router.
vi.mock("next/link", () => ({
  default: ({ onNavigate, prefetch, children, ...props }: React.ComponentProps<typeof Link>) => (
    <a
      {...props}
      href={String(props.href)}
      data-prefetch={prefetch}
      onClick={(event) => onNavigate?.({ preventDefault: () => event.preventDefault() })}
    >
      {children}
    </a>
  ),
}));
const pushState = window.history.pushState.bind(window.history);

const post = samplePost({ likedByMe: true, commentCount: 0 });

beforeEach(() => {
  stubBrowser();
  next.layout = "(main)";
  window.history.replaceState(null, "", "/?sort=top");
  window.history.pushState = (...entry) => {
    pushState(...entry);
    window.dispatchEvent(new Event(moved));
  };
});
afterEach(() => {
  cleanup();
  window.history.pushState = pushState;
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
    next.layout = "(spark)";
    window.history.replaceState(null, "", "/p/7");
    show();
    expect(window_()).toBeNull();
  });
});
