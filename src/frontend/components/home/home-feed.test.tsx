// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Post, PostAdded } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { feedPath, readFeedFilter } from "@/lib/feed";
import { fakeLive } from "@/lib/testing/fake-live";
import { startAt } from "@/lib/testing/next-page";
import { mira, samplePost, sampleViewer } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { HomeFeed } from "./home-feed";

const live = vi.hoisted(() => ({ current: null as unknown as ReturnType<typeof fakeLive> }));
vi.mock("@/lib/realtime/live", () => ({ useLive: () => live.current.live }));
vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

beforeEach(() => {
  stubBrowser();
  window.scrollTo = vi.fn();
  live.current = fakeLive();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const page = (...items: Post[]) => ({ items, nextCursor: null });
const old = samplePost({ id: 7, body: "The tide keeps its own diary." });

function show(address = "/", reloaded = page(old)) {
  startAt(address);
  const filter = readFeedFilter(new URL(address, "http://sparks.test").searchParams);
  stubApi({ [`GET ${feedPath(filter)}`]: reloaded });
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ViewerProvider viewer={sampleViewer} demo={false}>
        <HomeFeed initialFilter={filter} initial={page(old)} />
      </ViewerProvider>
    </QueryClientProvider>,
  );
  return queryClient;
}

function added(postId: number, changes: Partial<PostAdded> = {}) {
  const spark = { postId, authorId: mira.id, kind: "regular", hasPicture: false, toFollowers: false, ...changes };
  act(() => live.current.say("PostAdded", spark));
}

const pill = () => screen.queryByRole("button", { name: /new sparks?$/ });

it("counts what others post, and brings it in only when asked", async () => {
  show("/", page(samplePost({ id: 9, body: "Second." }), samplePost({ id: 8, body: "First." }), old));
  added(8);
  added(8, { toFollowers: true });
  expect(pill()?.textContent).toBe("1 new spark");
  added(9);
  added(10, { authorId: sampleViewer.id });
  expect(pill()?.textContent).toBe("2 new sparks");
  expect(screen.queryByText("First.")).toBeNull();

  fireEvent.click(pill()!);
  await screen.findByText("First.");
  await waitFor(() => expect(pill()).toBeNull());
});

it("shows the new ones when a reload leaves nothing from before", async () => {
  const queryClient = show("/", page(samplePost({ id: 9, body: "Second." }), samplePost({ id: 8, body: "First." })));
  void queryClient.invalidateQueries();
  await screen.findByText("First.");
  expect(pill()).toBeNull();
});

it.each<[string, Partial<PostAdded>, Partial<PostAdded>]>([
  ["/?kind=haiku", { kind: "haiku" }, { kind: "joke" }],
  ["/?pictures=1", { hasPicture: true }, { hasPicture: false }],
  ["/?feed=following", { toFollowers: true }, { toFollowers: false }],
])("counts only what %s would list", (address, listed, left) => {
  show(address);
  added(8, left);
  expect(pill()).toBeNull();
  added(9, listed);
  expect(pill()?.textContent).toBe("1 new spark");
});

it("says nothing of new sparks on Top", () => {
  show("/?sort=top");
  added(8);
  expect(pill()).toBeNull();
});
