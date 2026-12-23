// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Post } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { mira, sampleComment, sampleMember, samplePost, sampleViewer, theo } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { FeedPost } from "./feed-post";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));

const joke = samplePost({
  kind: "joke",
  body: "I asked for something strong.\n\nShe handed me the Wi-Fi password.",
  aiPrompt: "coffee shops",
});

let calls: string[];

beforeEach(() => {
  calls = stubApi({
    "GET /users/me/suggestions?limit=20": [sampleMember(mira)],
    "POST /posts/7/comments": sampleComment({ id: 41, body: "Same here.", author: sampleViewer }),
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  Object.defineProperty(document, "fonts", { configurable: true, value: { status: "loaded" } });
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Element.prototype.scrollTo = () => {};
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function show(initial: Post, viewer: typeof sampleViewer | null = sampleViewer) {
  function Cached() {
    const { data } = useQuery({ queryKey: queryKeys.post(initial.id), initialData: initial, staleTime: Infinity });
    return <FeedPost post={data} />;
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ViewerProvider viewer={viewer} demo={false}>
        <Cached />
      </ViewerProvider>
    </QueryClientProvider>,
  );
}

const words = () => screen.getByRole("article").textContent!;

describe("a spark in the feed", () => {
  it("says the idea first, and who drafted the rest", () => {
    show(joke);
    expect(words().indexOf("Coffee shops")).toBeLessThan(words().indexOf("I asked for something strong."));
    expect(screen.getByText(/Drafted with AI from Mira’s idea/)).toBeDefined();
  });

  it("turns a joke over before it opens it", () => {
    show(joke);
    expect(screen.getByRole("status").textContent).toBe("");
    const thing = screen.getByRole("link", { name: /I asked for something strong/ });
    expect(fireEvent.click(thing)).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("She handed me the Wi-Fi password.");
    expect(thing.textContent).toContain("Open the joke by Mira Vale");
  });

  it("names everyone who liked it, five faces at the most", () => {
    const likers = [mira, theo, ...[3, 4, 5].map((id) => ({ ...theo, id, displayName: `Fan ${id}` }))];
    show(samplePost({ likers, likeCount: 12 }));
    const liked = screen.getByRole("link", { name: /Liked by/ });
    expect(liked.textContent).toBe("+8Liked by Mira, Theo and 10 others");
  });

  it("offers to follow someone new, and never the viewer", async () => {
    show(samplePost());
    expect(await screen.findByRole("button", { name: "Follow Mira Vale" })).toBeDefined();
    cleanup();
    show(samplePost({ author: sampleViewer }));
    expect(screen.queryByRole("button", { name: /Follow/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Spark options" })).toBeDefined();
  });

  it("takes a comment and shows it at the end of the talk", async () => {
    show(samplePost({ commentCount: 1, lastComments: [sampleComment()] }));
    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Say something about it" });
    fireEvent.change(field, { target: { value: " Same here. " } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(screen.getByText("Same here.")).toBeDefined());
    expect(field.value).toBe("");
    expect(screen.getByRole("link", { name: "2 comments" })).toBeDefined();
    expect(calls).toContain("POST /posts/7/comments");
  });

  it("gives a guest nothing to write in", () => {
    show(samplePost({ commentCount: 1, lastComments: [sampleComment()] }), null);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Mine only keeps receipts.")).toBeDefined();
    expect(calls).toEqual([]);
  });
});
