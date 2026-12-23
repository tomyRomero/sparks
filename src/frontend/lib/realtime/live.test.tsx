// @vitest-environment jsdom
import { type InfiniteData, QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import type { ActivityNotice, Comment, CursorPage, Post } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { pages, sampleComment, samplePost } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { LiveProvider, useLive, useLiveConnected } from "./live";

vi.mock("next/navigation", () => ({
  usePathname: () => "/p/7",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

/** The live connection, with the API's end of it in the test's hands. */
const hub = vi.hoisted(() => ({
  handlers: new Map<string, (payload: unknown) => void>(),
  reconnecting: () => {},
  reconnected: () => {},
  closed: () => {},
  start: async () => {},
}));
vi.mock("@microsoft/signalr", () => {
  const connection = {
    state: "Connected",
    on: (event: string, handler: (payload: unknown) => void) => hub.handlers.set(event, handler),
    onreconnecting: (handler: () => void) => (hub.reconnecting = handler),
    onreconnected: (handler: () => void) => (hub.reconnected = handler),
    onclose: (handler: () => void) => (hub.closed = handler),
    start: () => hub.start(),
    stop: async () => {},
    send: async () => {},
  };
  const builder = {
    withUrl: () => builder,
    withAutomaticReconnect: () => builder,
    configureLogging: () => builder,
    build: () => connection,
  };
  return {
    HubConnectionBuilder: class {
      constructor() {
        return builder;
      }
    },
    HubConnectionState: { Connected: "Connected" },
    LogLevel: { None: 6 },
  };
});

let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  hub.handlers.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open(children?: React.ReactNode) {
  render(
    <QueryClientProvider client={queryClient}>
      <LiveProvider viewerId={1}>{children}</LiveProvider>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(hub.handlers.has("ActivityReceived")).toBe(true));
}

const push = (event: string, payload: object) => act(async () => hub.handlers.get(event)!(payload));

const notice: ActivityNotice = {
  kind: "comment",
  actor: { id: 2, username: "theo_lark", displayName: "Theo Lark", avatarUrl: null },
  postId: 7,
  commentId: 41,
  excerpt: "Mine only keeps receipts.",
};

describe("an open spark", () => {
  /** Reads the spark and its thread, as its page does. */
  function SparkPage() {
    useQuery({ queryKey: queryKeys.post(7), queryFn: () => api<Post>("/posts/7") });
    useQuery({
      queryKey: queryKeys.thread(7),
      queryFn: async () => pages(...(await api<CursorPage<Comment>>("/posts/7/comments")).items),
    });
    return null;
  }

  it("follows what happens to it, there and in every list", async () => {
    queryClient.setQueryData(queryKeys.post(7), samplePost());
    queryClient.setQueryData(queryKeys.thread(7), pages(sampleComment()));
    queryClient.setQueryData(queryKeys.feed({}), pages(samplePost()));
    const calls = stubApi({
      "GET /posts/7": samplePost({ commentCount: 3 }),
      "GET /posts/7/comments": { items: [sampleComment(), sampleComment({ id: 41 })], nextCursor: null },
    });

    await open(<SparkPage />);
    await push("ActivityReceived", notice);

    await waitFor(() => expect(queryClient.getQueryData<Post>(queryKeys.post(7))?.commentCount).toBe(3));
    const feed = queryClient.getQueryData<InfiniteData<CursorPage<Post>>>(queryKeys.feed({}));
    expect(feed?.pages[0].items[0].commentCount).toBe(3);
    const thread = queryClient.getQueryData<InfiniteData<CursorPage<Comment>>>(queryKeys.thread(7));
    expect(thread?.pages[0].items.map(({ id }) => id)).toEqual([40, 41]);
    expect(calls.filter((call) => call === "GET /posts/7")).toHaveLength(1);
  });

  it("doesn't fetch its comments again for a like", async () => {
    queryClient.setQueryData(queryKeys.post(7), samplePost());
    queryClient.setQueryData(queryKeys.thread(7), pages(sampleComment()));
    const calls = stubApi({ "GET /posts/7": samplePost({ likeCount: 4 }) });

    await open(<SparkPage />);
    calls.length = 0;
    await push("ActivityReceived", { ...notice, kind: "postLike", commentId: null });

    await waitFor(() => expect(queryClient.getQueryData<Post>(queryKeys.post(7))?.likeCount).toBe(4));
    expect(calls).not.toContain("GET /posts/7/comments");
  });

  it("isn't fetched when nothing shows it", async () => {
    const calls = stubApi({ "GET /posts/7": samplePost() });
    await open();
    await push("ActivityReceived", notice);
    expect(calls).not.toContain("GET /posts/7");
  });
});

it("doesn't connect for someone who left while the connection was downloading", async () => {
  stubApi({});
  const start = vi.spyOn(hub, "start");
  const page = render(
    <QueryClientProvider client={queryClient}>
      <LiveProvider viewerId={1}>{null}</LiveProvider>
    </QueryClientProvider>,
  );
  page.unmount();
  await waitFor(() => expect(hub.handlers.has("ActivityReceived")).toBe(true));
  expect(start).not.toHaveBeenCalled();
  start.mockRestore();
});

// React throws away the server's HTML for any part of the page still loading when a context above it changes.
it("tells only those who ask that it's connected", async () => {
  stubApi({});
  const page = vi.fn();
  function Page() {
    page(useLive());
    return <Status />;
  }
  function Status() {
    return useLiveConnected() ? "Connected" : "Connecting";
  }

  await open(<Page />);
  expect(await screen.findByText("Connected")).toBeTruthy();
  expect(page).toHaveBeenCalledOnce();
});

describe("connecting", () => {
  const none = { items: [], nextCursor: null };
  /** What a message could have changed since the page was rendered. */
  const messages = [
    { key: queryKeys.inbox, path: "/conversations" },
    { key: queryKeys.messages(4), path: "/conversations/4/messages" },
    { key: queryKeys.unreadMessages, path: "/conversations/unread-count" },
  ];
  const everything = [
    ...messages,
    { key: queryKeys.unreadActivity, path: "/activity/unread-count" },
    { key: queryKeys.activityList(undefined), path: "/activity" },
    { key: queryKeys.presenceAround, path: "/presence/around" },
    { key: queryKeys.post(7), path: "/posts/7" },
    { key: queryKeys.thread(7), path: "/posts/7/comments" },
    { key: queryKeys.suggestions, path: "/users/me/suggestions" },
  ];
  const reads = (list: { path: string }[]) => list.map(({ path }) => `GET ${path}`).toSorted();

  function Everything() {
    for (const { key, path } of everything) {
      // eslint-disable-next-line react-hooks/rules-of-hooks -- the list never changes
      useQuery({ queryKey: key, queryFn: () => api(path) });
    }
    return <Status />;
  }

  function Status() {
    return useLiveConnected() ? "Connected" : "Connecting";
  }

  let calls: string[];
  beforeEach(() => {
    for (const { key } of everything) queryClient.setQueryData(key, none);
    calls = stubApi(Object.fromEntries(everything.map(({ path }) => [`GET ${path}`, none])));
  });
  afterEach(() => vi.restoreAllMocks());

  it("asks again only for messages the first time, and for everything after a gap", async () => {
    await open(<Everything />);
    await waitFor(() => expect(calls.toSorted()).toEqual(reads(messages)));

    calls.length = 0;
    act(() => hub.reconnecting());
    expect(screen.getByText("Connecting")).toBeTruthy();
    await act(async () => hub.reconnected());
    expect(screen.getByText("Connected")).toBeTruthy();
    await waitFor(() => expect(calls.toSorted()).toEqual(reads(everything)));
  });

  it("asks for everything when it took more than one try", async () => {
    vi.spyOn(hub, "start").mockRejectedValueOnce(new Error("No network"));
    stubApi({});
    calls = stubApi({
      ...Object.fromEntries(everything.map(({ path }) => [`GET ${path}`, none])),
      "POST /auth/refresh": {},
    });

    await open(<Everything />);
    await screen.findByText("Connected", undefined, { timeout: 3000 });
    await waitFor(() => expect(calls.filter((call) => call.startsWith("GET")).toSorted()).toEqual(reads(everything)));
  });

  it("starts again when it closes, and catches up", async () => {
    await open(<Everything />);
    await waitFor(() => expect(calls.toSorted()).toEqual(reads(messages)));

    calls.length = 0;
    await act(async () => hub.closed());
    await screen.findByText("Connected");
    await waitFor(() => expect(calls.toSorted()).toEqual(reads(everything)));
  });
});
