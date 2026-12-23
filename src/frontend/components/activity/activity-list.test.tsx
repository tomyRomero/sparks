// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActivityFilter, ActivityItem } from "@/lib/api/types";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ActivityList } from "./activity-list";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));
// Scrolled-to paging and link prefetching aren't what this is about.
vi.mock("@/components/ui/list-footer", () => ({ ListFooter: () => null }));
vi.mock("@/components/ui/intent-link", () => ({ IntentLink: ({ children }: React.PropsWithChildren) => children }));

beforeEach(stubBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const like: ActivityItem = {
  kind: "postLike",
  at: "2026-09-30T12:00:00Z",
  actors: [{ id: 2, username: "theo_lark", displayName: "Theo Lark", avatarUrl: null }],
  count: 1,
  postId: 7,
  post: {
    id: 7,
    kind: "haiku",
    body: "The tide keeps its own diary.",
    imageUrl: null,
    author: { id: 1, username: "mira_vale", displayName: "Mira Vale", avatarUrl: null },
    createdAt: "2026-09-29T12:00:00Z",
  },
  commentId: null,
  excerpt: "The tide keeps its own diary.",
  unread: true,
};
const comment: ActivityItem = {
  ...like,
  kind: "comment",
  at: "2026-09-30T11:00:00Z",
  commentId: 40,
  excerpt: "Mine only keeps a list.",
};
const read = "POST /activity/read";

function open(filter: ActivityFilter | undefined, items: ActivityItem[], answers = {}) {
  window.history.replaceState(null, "", filter ? `/activity?filter=${filter}` : "/activity");
  const calls = stubApi({
    [read]: () => new Response(null, { status: 204 }),
    "GET /activity": { items: [like, comment], nextCursor: null },
    "GET /activity?filter=likes": { items: [like], nextCursor: null },
    ...answers,
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ActivityList
        initialFilter={filter}
        initial={{ items, nextCursor: null }}
        now="2026-09-30T12:05:00Z"
        viewerUsername="mira_vale"
      />
    </QueryClientProvider>,
  );
  return calls;
}

describe("activity is marked read", () => {
  it("when all of it is on screen", async () => {
    const calls = open(undefined, [like, comment]);
    await waitFor(() => expect(calls).toEqual(["GET /activity", read]));
    expect(screen.getAllByText("New:", { exact: false })).toHaveLength(2);
  });

  it("by what is there now, not by a page that was kept from before", async () => {
    const seen = { items: [{ ...like, unread: false }], nextCursor: null };
    const calls = open(undefined, [like], { "GET /activity": seen });
    await waitFor(() => expect(screen.queryByText("New:", { exact: false })).toBeNull());
    expect(calls).not.toContain(read);
  });

  it("not by a filter, which leaves the rest unseen", async () => {
    const calls = open("likes", [like]);
    await new Promise((settled) => setTimeout(settled, 50));
    expect(calls).not.toContain(read);
  });

  it("once the filter comes off", async () => {
    const calls = open("likes", [like]);
    fireEvent.click(screen.getByText("All"));
    await waitFor(() => expect(calls).toContain(read));
    expect(screen.getAllByText("New:", { exact: false })).toHaveLength(2);

    // Once a visit, whatever is chosen after.
    fireEvent.click(screen.getByText("Likes"));
    fireEvent.click(screen.getByText("All"));
    await new Promise((settled) => setTimeout(settled, 50));
    expect(calls.filter((call) => call === read)).toHaveLength(1);
  });
});

describe("a row says who did what to which spark", () => {
  const people = ["Sofia Ruiz", "Theo Lark", "Kai Moss"].map((displayName, index) => ({
    id: index + 2,
    username: `member_${index}`,
    displayName,
    avatarUrl: null,
  }));
  const row = () => screen.getByRole("region", { name: "Last 24 hours" }).textContent;

  it.each<[says: string, item: ActivityItem]>([
    ["Theo Lark liked your haiku", like],
    ["Sofia Ruiz, Theo Lark and 2 others liked your haiku", { ...like, actors: people, count: 4 }],
    ["Theo Lark commented on your haiku", comment],
    ["Theo Lark replied to your comment", { ...comment, kind: "reply" }],
    ["Theo Lark liked your comment", { ...comment, kind: "commentLike" }],
    [
      "Sofia Ruiz and Theo Lark followed you",
      { ...like, kind: "follow", actors: people.slice(0, 2), count: 2, postId: null, post: null, excerpt: null },
    ],
  ])("%s", (says, item) => {
    open(undefined, [item]);
    expect(row()).toContain(says);
  });

  it("with the words that were said, but not a liked spark's own", () => {
    open(undefined, [comment]);
    expect(row()).toContain("Mine only keeps a list.");
    cleanup();
    open(undefined, [like]);
    expect(screen.queryByText("“The tide keeps its own diary.”")).toBeNull();
  });
});

it("offers a new spark when nothing has happened, and nothing under a filter", async () => {
  open(undefined, []);
  screen.getByRole("link", { name: "New spark" });
  stubApi({ "GET /activity?filter=likes": { items: [], nextCursor: null } });
  fireEvent.click(screen.getByText("Likes"));
  await screen.findByText("No likes yet.");
  expect(screen.queryByRole("link", { name: "New spark" })).toBeNull();
});

it("says when a filter failed to load, not that there's nothing", async () => {
  open(undefined, [comment]);
  stubApi({ "GET /activity?filter=likes": () => new Response("{}", { status: 503 }) });
  fireEvent.click(screen.getByText("Likes"));
  await screen.findByRole("button", { name: "Try again" });
  expect(screen.queryByText("No likes yet.")).toBeNull();
});
