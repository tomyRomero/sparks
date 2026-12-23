// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Conversation, Message } from "@/lib/api/types";
import { onSessionEnd } from "@/lib/auth/session-end";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { addCachedMessage } from "@/lib/queries/messages";
import { isWriting } from "@/lib/show-error";
import { fakeLive } from "@/lib/testing/fake-live";
import { sampleViewer, theo } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { forgetUnsentChats } from "@/lib/unsent-chat";
import { Chat } from "./chat";

const live = vi.hoisted(() => ({ current: null as unknown as ReturnType<typeof fakeLive> }));
vi.mock("@/lib/realtime/live", () => ({
  useLive: () => live.current.live,
  useLiveConnected: () => live.current.useConnected(),
}));
vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

/** How tall the words are and how much of them shows: jsdom lays nothing out. */
const layout = { words: 2000, shown: 500 };

beforeEach(() => {
  stubBrowser();
  forgetUnsentChats();
  live.current = fakeLive();
  Object.assign(layout, { words: 2000, shown: 500 });
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => layout.words);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => layout.shown);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const conversation: Conversation = {
  id: 4,
  with: theo,
  lastMessage: null,
  unreadCount: 0,
  lastMessageAt: "2026-09-30T12:00:00Z",
};

function message(id: number, from: number, changes: Partial<Message> = {}): Message {
  return {
    id,
    conversationId: 4,
    senderId: from,
    body: `Message ${id}`,
    sharedPost: null,
    createdAt: new Date(Date.UTC(2026, 8, 30, 12, id)).toISOString(),
    readAt: "2026-09-30T13:00:00Z",
    ...changes,
  };
}
const theirs = (id: number, changes?: Partial<Message>) => message(id, theo.id, changes);
const mine = (id: number, changes?: Partial<Message>) => message(id, sampleViewer.id, changes);

const send = "POST /conversations/4/messages";
const read = "POST /conversations/4/read";
const earlier = "GET /conversations/4/messages?cursor=10";

type Open = { messages?: Message[]; more?: boolean; answers?: Parameters<typeof stubApi>[0] };

/** A conversation, newest message first, as its page opens it. */
function open({ messages = [mine(12), theirs(11), mine(10)], more = false, answers = {} }: Open = {}) {
  const calls = stubApi({
    "GET /presence?ids=2": [{ userId: theo.id, online: true, lastSeenAt: null }],
    [read]: () => new Response(null, { status: 204 }),
    ...answers,
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });
  const page = render(
    <QueryClientProvider client={queryClient}>
      <ViewerProvider viewer={sampleViewer} demo={false}>
        <Chat
          conversation={conversation}
          initial={{ items: messages, nextCursor: more ? 10 : null }}
          viewer={sampleViewer}
        />
      </ViewerProvider>
    </QueryClientProvider>,
  );
  const words = page.container.querySelector<HTMLElement>(".overflow-y-auto")!;
  return {
    calls,
    words,
    leave: page.unmount,
    scrollTo(top: number) {
      words.scrollTop = top;
      fireEvent.scroll(words);
    },
    /** What the live connection does when someone says something. */
    arrive(said: Message) {
      act(() => {
        layout.words += 100;
        addCachedMessage(queryClient, said);
        live.current.say("MessageReceived", said);
      });
    },
  };
}

const field = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message Theo Lark" });
function write(words: string) {
  fireEvent.change(field(), { target: { value: words } });
}
function say(words: string) {
  write(words);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
}
const settled = () => act(() => new Promise((done) => setTimeout(done, 20)));

describe("where the reader is", () => {
  it("starts at the newest message, and follows new ones from there", async () => {
    const { words, arrive } = open();
    expect(words.scrollTop).toBe(2000);
    arrive(theirs(13));
    await waitFor(() => expect(words.scrollTop).toBe(2100));
  });

  it("stays put when the other person starts or stops typing, though the last words were the reader's", () => {
    const { words, scrollTo } = open();
    scrollTo(300);
    act(() => live.current.say("Typing", { conversationId: 4, userId: theo.id }));
    expect(screen.getByText(/Theo Lark is typing/)).toBeTruthy();
    expect(words.scrollTop).toBe(300);
  });

  it("goes back down to what they send", async () => {
    const { words, scrollTo } = open({ answers: { [send]: mine(13) } });
    scrollTo(300);
    say("One more thing");
    expect(words.scrollTop).toBe(2000);
    await settled();
  });

  it("keeps its place, wherever they scrolled to since, when earlier messages arrive", async () => {
    const before = later();
    const { words, scrollTo } = open({ more: true, answers: { [earlier]: before.answer } });
    scrollTo(100);
    scrollTo(640);
    layout.words = 5000;
    before.give({ items: [theirs(9), theirs(8)], nextCursor: null });
    await screen.findByText("Message 9");
    expect(words.scrollTop).toBe(5000 - (2000 - 640));
  });
});

describe("what has been read", () => {
  it("is what they've come down to", async () => {
    const { calls, arrive, scrollTo } = open();
    scrollTo(300);
    arrive(theirs(13, { readAt: null }));
    await settled();
    expect(calls).not.toContain(read);

    fireEvent.click(screen.getByRole("button", { name: "New messages" }));
    await waitFor(() => expect(calls).toContain(read));
    expect(screen.queryByRole("button", { name: "New messages" })).toBeNull();
  });

  it("is everything when they're at the end of it", async () => {
    const { calls } = open({ messages: [theirs(12, { readAt: null })] });
    await waitFor(() => expect(calls).toContain(read));
  });

  it("isn't anything while the tab is hidden", async () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const { calls } = open({ messages: [theirs(12, { readAt: null })] });
    await settled();
    expect(calls).not.toContain(read);
  });
});

describe("what's being written", () => {
  it("is there after going somewhere else and coming back", () => {
    const { leave } = open();
    write("Half a thought");
    leave();
    open();
    expect(field().value).toBe("Half a thought");
  });

  it("goes with Enter where there are keys, and takes a new line from a phone's", async () => {
    const { calls } = open({ answers: { [send]: mine(13) } });
    write("First line");
    fireEvent.keyDown(field(), { key: "Enter", shiftKey: true });
    expect(calls).not.toContain(send);
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(calls).toContain(send);
    await settled();
    cleanup();

    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(pointer: coarse)", addEventListener() {} }));
    const phone = open({ answers: { [send]: mine(13) } });
    write("First line");
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(phone.calls).not.toContain(send);
  });
});

describe("a message on its way", () => {
  it("is one message once it has arrived, however that is learned first", async () => {
    const sent = later();
    const { arrive } = open({ answers: { [send]: sent.answer } });
    say("Only once");
    arrive(mine(13, { body: "Only once", readAt: null }));
    await settled();
    expect(screen.getAllByText("Only once")).toHaveLength(1);
    sent.give(mine(13, { body: "Only once", readAt: null }));
    await settled();
    expect(screen.getAllByText("Only once")).toHaveLength(1);
  });

  it("goes in the order it was written, one at a time", async () => {
    const first = later();
    const { calls } = open({ answers: { [send]: first.answer } });
    say("One");
    say("Two");
    await settled();
    expect(calls.filter((call) => call === send)).toHaveLength(1);
    first.give(mine(13, { body: "One" }));
    await waitFor(() => expect(calls.filter((call) => call === send)).toHaveLength(2));
  });

  it("can be sent again when it failed, or given up", async () => {
    let up = false;
    const answers = { [send]: () => (up ? mine(13, { body: "Hello?" }) : new Response("{}", { status: 500 })) };
    const { calls } = open({ answers });
    say("Hello?");
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    up = true;
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.queryByText("Not sent.")).toBeNull());
    expect(screen.getAllByText("Hello?")).toHaveLength(1);
    expect(calls.filter((call) => call === send)).toHaveLength(3);

    up = false;
    say("Never mind");
    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));
    expect(screen.queryByText("Never mind")).toBeNull();
    expect(isWriting()).toBe(false);
  });

  it("is kept, and offered again, when the session turns out to be over", async () => {
    let writing: boolean | undefined;
    const stop = onSessionEnd(() => (writing = isWriting()));
    const signedOut = () => new Response("{}", { status: 401 });
    const { leave } = open({ answers: { [send]: signedOut, "POST /auth/refresh": signedOut } });
    say("Half an hour of thought");
    await screen.findByText("Not sent.");
    expect(writing).toBe(true);
    stop();

    // They sign in, and come back to a page that has just loaded.
    leave();
    const { calls } = open({ answers: { [send]: mine(13, { body: "Half an hour of thought" }) } });
    expect(calls).not.toContain(send);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(screen.queryByText("Not sent.")).toBeNull());
    expect(screen.getAllByText("Half an hour of thought")).toHaveLength(1);
  });

  it("waits for the connection, and goes when it's back", async () => {
    let up = false;
    const answers = {
      [send]: () => (up ? mine(13, { body: "From a tunnel" }) : Promise.reject(new TypeError("Failed to fetch"))),
    };
    const { calls } = open({ answers });
    act(() => live.current.connect(false));
    say("From a tunnel");
    expect(await screen.findByText("Not sent yet.")).toBeTruthy();

    up = true;
    act(() => live.current.connect(true));
    await waitFor(() => expect(calls.filter((call) => call === send)).toHaveLength(2));
    await waitFor(() => expect(screen.queryByText("Not sent yet.")).toBeNull());
  });
});

it("tells a screen reader each new message once", () => {
  const { arrive } = open();
  arrive(theirs(13, { body: "Are you there?" }));
  expect(screen.getAllByText("Theo Lark: Are you there?")).toHaveLength(1);
  arrive(mine(14, { body: "I am" }));
  expect(screen.queryByText("Ada Moss: I am")).toBeNull();
});
