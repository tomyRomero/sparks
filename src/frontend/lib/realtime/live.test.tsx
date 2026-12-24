// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/queries/keys";
import { stubApi } from "@/lib/testing/stub-api";
import { LiveProvider, useLiveConnected } from "./live";

vi.mock("next/navigation", () => ({
  usePathname: () => "/p/7",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

/** The API's end of the live connection. */
const hub = vi.hoisted(() => ({
  reconnecting: () => {},
  reconnected: () => {},
  closed: () => {},
}));
vi.mock("@microsoft/signalr", () => {
  const connection = {
    state: "Connected",
    on: () => {},
    onreconnecting: (handler: () => void) => (hub.reconnecting = handler),
    onreconnected: (handler: () => void) => (hub.reconnected = handler),
    onclose: (handler: () => void) => (hub.closed = handler),
    start: async () => {},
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

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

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
  return useLiveConnected() ? "Connected" : "Connecting";
}

async function open() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  const none = { items: [], nextCursor: null };
  for (const { key } of everything) queryClient.setQueryData(key, none);
  const calls = stubApi(Object.fromEntries(everything.map(({ path }) => [`GET ${path}`, none])));
  render(
    <QueryClientProvider client={queryClient}>
      <LiveProvider viewerId={1}>
        <Everything />
      </LiveProvider>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(calls.toSorted()).toEqual(reads(messages)));
  calls.length = 0;
  return calls;
}

it("asks again only for messages when it first connects, and for everything after a gap", async () => {
  const calls = await open();
  act(() => hub.reconnecting());
  expect(screen.getByText("Connecting")).toBeTruthy();
  await act(async () => hub.reconnected());
  expect(screen.getByText("Connected")).toBeTruthy();
  await waitFor(() => expect(calls.toSorted()).toEqual(reads(everything)));
});

it("connects again when the connection closes, and catches up", async () => {
  const calls = await open();
  await act(async () => hub.closed());
  await screen.findByText("Connected");
  await waitFor(() => expect(calls.toSorted()).toEqual(reads(everything)));
});
