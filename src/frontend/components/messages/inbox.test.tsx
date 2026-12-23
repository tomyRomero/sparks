// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { Conversation } from "@/lib/api/types";
import { stubApi } from "@/lib/testing/stub-api";
import { Inbox } from "./inbox";

vi.mock("next/navigation", () => ({ useSelectedLayoutSegment: () => null }));
vi.mock("./new-message-dialog", () => ({ NewMessageDialog: () => null }));
vi.mock("@/components/ui/hint", () => ({ Hint: ({ children }: React.PropsWithChildren) => children }));
vi.mock("@/components/ui/intent-link", () => ({ IntentLink: ({ children }: React.PropsWithChildren) => children }));
vi.mock("@/components/ui/list-footer", () => ({
  ListFooter: ({ hasNextPage }: { hasNextPage: boolean }) => hasNextPage && <button type="button">Load more</button>,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function conversation(id: number, displayName: string): Conversation {
  const username = displayName.toLowerCase().replace(" ", "_");
  return {
    id,
    with: { id: id + 100, username, displayName, avatarUrl: null },
    lastMessage: null,
    unreadCount: 0,
    lastMessageAt: "2026-09-30T12:00:00Z",
  };
}

/** An inbox whose first page is Mira and Theo, with more beyond it. */
function open(answers: Parameters<typeof stubApi>[0]) {
  const calls = stubApi({ "GET /presence?ids=101&ids=102": [], "GET /presence?ids=109": [], ...answers });
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <Inbox
        initial={{ items: [conversation(1, "Mira Vale"), conversation(2, "Theo Lark")], nextCursor: "next" }}
        viewerId={9}
      />
    </QueryClientProvider>,
  );
  return calls;
}

const search = (text: string) => fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });

it("finds a conversation that isn't loaded yet", async () => {
  open({ "GET /conversations?q=juniper": { items: [conversation(9, "Juniper Moss")], nextCursor: null } });
  search("juniper");
  expect(await screen.findByText("Juniper Moss")).toBeTruthy();
  expect(screen.queryByText("Mira Vale")).toBeNull();

  search("");
  expect(await screen.findByText("Mira Vale")).toBeTruthy();
});

it("only says there's no one once the API has", async () => {
  open({ "GET /conversations?q=nobody%20here": { items: [], nextCursor: null } });
  search("nobody here");
  expect(screen.queryByText(/No conversation with/)).toBeNull();
  expect(await screen.findByText("No conversation with “nobody here”.")).toBeTruthy();
  // The box stays, to try another name.
  expect(screen.getByRole("searchbox")).toBeTruthy();
});

it("says when a search failed, and tries it again", async () => {
  let down = true;
  const calls = open({
    "GET /conversations?q=juniper": () =>
      down ? new Response("{}", { status: 503 }) : { items: [conversation(9, "Juniper Moss")], nextCursor: null },
  });
  search("juniper");
  const again = await screen.findByRole("button", { name: "Try again" });
  expect(screen.queryByText(/No conversation with/)).toBeNull();

  down = false;
  fireEvent.click(again);
  expect(await screen.findByText("Juniper Moss")).toBeTruthy();
  await waitFor(() => expect(calls.filter((call) => call.includes("q=juniper"))).toHaveLength(2));
});
