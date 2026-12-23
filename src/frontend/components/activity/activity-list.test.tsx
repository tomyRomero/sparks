// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActivityFilter, ActivityItem } from "@/lib/api/types";
import { stubApi } from "@/lib/testing/stub-api";
import { ActivityList } from "./activity-list";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));
// Scrolled-to paging and link prefetching aren't what this is about.
vi.mock("@/components/ui/list-footer", () => ({ ListFooter: () => null }));
vi.mock("@/components/ui/intent-link", () => ({ IntentLink: ({ children }: React.PropsWithChildren) => children }));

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
  commentId: null,
  excerpt: "The tide keeps its own diary.",
  unread: true,
};
const comment: ActivityItem = { ...like, kind: "comment", at: "2026-09-30T11:00:00Z", commentId: 40 };
const read = "POST /activity/read";

function open(filter: ActivityFilter | undefined, items: ActivityItem[]) {
  window.history.replaceState(null, "", filter ? `/activity?filter=${filter}` : "/activity");
  const calls = stubApi({
    [read]: () => new Response(null, { status: 204 }),
    "GET /activity": { items: [like, comment], nextCursor: null },
    "GET /activity?filter=likes": { items: [like], nextCursor: null },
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
    await waitFor(() => expect(calls).toEqual([read]));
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

it("says when a filter failed to load, not that there's nothing", async () => {
  open(undefined, [comment]);
  stubApi({ "GET /activity?filter=likes": () => new Response("{}", { status: 503 }) });
  fireEvent.click(screen.getByText("Likes"));
  await screen.findByRole("button", { name: "Try again" });
  expect(screen.queryByText("No likes yet")).toBeNull();
});
