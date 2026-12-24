// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Conversation, Message } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { addCachedMessage } from "@/lib/queries/messages";
import { isWriting } from "@/lib/show-error";
import { fakeLive } from "@/lib/testing/fake-live";
import { inAnotherTab } from "@/lib/testing/other-tab";
import { sampleViewer, theo } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { chatKey, forgetUnsentChats, type Outgoing, unsentChat } from "@/lib/unsent-chat";
import { Chat } from "./chat";
import { SendUnreached } from "./send-unreached";

const live = vi.hoisted(() => ({ current: null as unknown as ReturnType<typeof fakeLive> }));
vi.mock("@/lib/realtime/live", () => ({
  useLive: () => live.current.live,
  useLiveConnected: () => live.current.useConnected(),
}));
vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

/** Stands in for the heights, as jsdom lays nothing out. */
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
    key: null,
    ...changes,
  };
}
const chat = chatKey(sampleViewer.id, 4);
const keyOf = (words: string) => unsentChat(chat).outbox.find(({ body }) => body === words)?.key;
const theirs = (id: number, changes?: Partial<Message>) => message(id, theo.id, changes);
const mine = (id: number, changes?: Partial<Message>) => message(id, sampleViewer.id, changes);

const send = "POST /conversations/4/messages";
const latest = "GET /conversations/4/messages";
const read = "POST /conversations/4/read";
const earlier = "GET /conversations/4/messages?cursor=next";

type Open = { messages?: Message[]; more?: boolean; answers?: Parameters<typeof stubApi>[0] };

/** Newest message first, as the API gives them. */
function open({ messages = [mine(12), theirs(11), mine(10)], more = false, answers = {} }: Open = {}) {
  const nextCursor = more ? "next" : null;
  const history = [...messages];
  const calls = stubApi({
    "GET /presence?ids=2": [{ userId: theo.id, online: true, lastSeenAt: null }],
    [read]: () => new Response(null, { status: 204 }),
    [latest]: () => ({ items: history, nextCursor }),
    ...answers,
    [send]: async () => {
      const key = unsentChat(chat).outbox.find(({ state }) => state === "sending")?.key;
      const answer = answers[send];
      const sent = typeof answer === "function" ? await answer() : answer;
      if (sent instanceof Response) return sent;
      const message = { ...sent, key } as Message;
      if (!history.some(({ id }) => id === message.id)) history.unshift(message);
      return message;
    },
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });
  const at = (there: boolean) => (
    <QueryClientProvider client={queryClient}>
      <ViewerProvider viewer={sampleViewer} demo={false}>
        <SendUnreached viewerId={sampleViewer.id} />
        {there && <Chat conversation={conversation} initial={{ items: messages, nextCursor }} viewer={sampleViewer} />}
      </ViewerProvider>
    </QueryClientProvider>
  );
  const page = render(at(true));
  const words = page.container.querySelector<HTMLElement>(".overflow-y-auto")!;
  return {
    calls,
    words,
    leave: page.unmount,
    reconnect() {
      act(() => live.current.connect(true));
      void queryClient.invalidateQueries({ queryKey: queryKeys.allMessages });
    },
    goElsewhere: () => page.rerender(at(false)),
    scrollTo(top: number) {
      words.scrollTop = top;
      fireEvent.scroll(words);
    },
    arrive(message: Message) {
      act(() => {
        layout.words += 100;
        history.unshift(message);
        addCachedMessage(queryClient, message);
        live.current.say("MessageReceived", message);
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

describe("scrolling", () => {
  it("starts at the newest message, and follows new ones", async () => {
    const { words, arrive } = open();
    expect(words.scrollTop).toBe(2000);
    arrive(theirs(13));
    await waitFor(() => expect(words.scrollTop).toBe(2100));
  });

  it("keeps its place when earlier messages load above", async () => {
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

it("a message that arrives while earlier ones load isn't lost", async () => {
  const before = later();
  const { arrive } = open({
    messages: [mine(12, { readAt: null })],
    more: true,
    answers: { [earlier]: before.answer },
  });
  arrive(theirs(13));
  before.give({ items: [theirs(9)], nextCursor: null });
  await screen.findByText("Message 9");
  expect(screen.getByText("Message 13")).toBeTruthy();
});

describe("marking messages read", () => {
  it("waits until they've scrolled down to them", async () => {
    const { calls, arrive, scrollTo } = open();
    scrollTo(300);
    arrive(theirs(13, { readAt: null }));
    await settled();
    expect(calls).not.toContain(read);

    fireEvent.click(screen.getByRole("button", { name: "New messages" }));
    await waitFor(() => expect(calls).toContain(read));
    expect(screen.queryByRole("button", { name: "New messages" })).toBeNull();
  });

  it("waits while the tab is hidden", async () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const { calls } = open({ messages: [theirs(12, { readAt: null })] });
    await settled();
    expect(calls).not.toContain(read);
  });
});

describe("the message being written", () => {
  it("is still there after leaving the chat and coming back", () => {
    const { leave } = open();
    write("Half a thought");
    leave();
    open();
    expect(field().value).toBe("Half a thought");
  });

  it("is sent by Enter on a keyboard, but gets a new line on a phone", async () => {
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

describe("sending a message", () => {
  it("shows it once, whether the live update or the answer comes first", async () => {
    const sent = later();
    const { arrive } = open({ answers: { [send]: sent.answer } });
    say("Only once");
    arrive(mine(13, { body: "Only once", key: keyOf("Only once") }));
    await settled();
    expect(screen.getAllByText("Only once")).toHaveLength(1);
    sent.give(mine(13, { body: "Only once" }));
    await settled();
    expect(screen.getAllByText("Only once")).toHaveLength(1);
  });

  it("sends one at a time, in the order they were written", async () => {
    const first = later();
    const { calls } = open({ answers: { [send]: first.answer } });
    say("One");
    say("Two");
    await settled();
    expect(calls.filter((call) => call === send)).toHaveLength(1);
    first.give(mine(13, { body: "One" }));
    await waitFor(() => expect(calls.filter((call) => call === send)).toHaveLength(2));
  });

  it("lets a failed message be sent again or removed", async () => {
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

  it("tells apart two messages with the same words", async () => {
    const [first, second] = [later(), later()];
    let sent = 0;
    const { arrive } = open({ answers: { [send]: () => (sent++ === 0 ? first.answer() : second.answer()) } });
    say("Ha");
    say("Ha");
    arrive(mine(13, { body: "Ha", key: keyOf("Ha") }));
    await settled();
    expect(screen.getAllByText("Ha")).toHaveLength(2);
    first.give(mine(13, { body: "Ha" }));
    second.give(mine(14, { body: "Ha" }));
    await waitFor(() => expect(screen.queryByText("Sending…")).toBeNull());
    expect(sent).toBe(2);
    expect(screen.getAllByText("Ha")).toHaveLength(2);
  });

  describe("without a connection", () => {
    /** `up` brings the API back. */
    async function sayOffline() {
      let there = false;
      const outOfReach = () => Promise.reject(new TypeError("Failed to fetch"));
      const page = open({
        answers: { [send]: () => (there ? mine(13, { body: "From a tunnel" }) : outOfReach()) },
      });
      act(() => live.current.connect(false));
      say("From a tunnel");
      expect(await screen.findByText("Not sent yet.")).toBeTruthy();
      return {
        ...page,
        sends: () => page.calls.filter((call) => call === send).length,
        up() {
          there = true;
          page.reconnect();
        },
      };
    }

    it("sends it once the connection is back, on any page", async () => {
      const { goElsewhere, up, sends } = await sayOffline();
      goElsewhere();
      up();
      await waitFor(() => expect(sends()).toBe(2));
      await waitFor(() => expect(unsentChat(chat).outbox).toEqual([]));
    });

    it("shows it once when it was sent but the answer was lost", async () => {
      const { arrive } = await sayOffline();
      arrive(mine(13, { body: "From a tunnel", key: keyOf("From a tunnel") }));
      await waitFor(() => expect(screen.queryByText("Not sent yet.")).toBeNull());
      expect(screen.getAllByText("From a tunnel")).toHaveLength(1);
    });
  });
});

describe("the same conversation in another tab", () => {
  const there = (state: Outgoing["state"], body = "From the other tab"): Outgoing => ({
    key: body,
    body,
    sharedPost: null,
    state,
  });
  const elsewhere = (value: object | null) => act(() => inAnotherTab(chat, value));

  it("shows its messages as they're sent, without sending them too", async () => {
    const { calls } = open({ answers: { [send]: mine(13, { body: "From here" }) } });
    elsewhere({ text: "", outbox: [there("waiting")] });
    expect(screen.getByText("From the other tab")).toBeTruthy();
    say("From here");
    await settled();
    expect(calls.filter((call) => call === send)).toHaveLength(1);
    expect(screen.getByText("Sending…")).toBeTruthy();

    elsewhere(null);
    expect(screen.queryByText("From the other tab")).toBeNull();
  });

  it("keeps charge of its own unsent list, which this tab never overwrites", async () => {
    const { arrive } = open();
    elsewhere({ text: "", outbox: [there("sending")] });
    arrive(mine(13, { body: "From the other tab", key: "From the other tab" }));
    await waitFor(() => expect(screen.queryByText("Sending…")).toBeNull());
    expect(screen.getAllByText("From the other tab")).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(chat)!).outbox).toHaveLength(1);
  });

  it("sends its own waiting messages when the connection is back", async () => {
    const { calls, reconnect } = open({ answers: { [send]: mine(13) } });
    act(() => live.current.connect(false));
    elsewhere({ text: "", outbox: [there("unreached")] });
    reconnect();
    await settled();
    expect(calls).not.toContain(send);
    // The other tab may be gone by now.
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("clears the message being written when they sign out there", () => {
    open();
    write("Half a thought");
    elsewhere(null);
    expect(field().value).toBe("");
    expect(localStorage.getItem(chat)).toBeNull();
  });
});

it("tells a screen reader each new message once", () => {
  const { arrive } = open();
  arrive(theirs(13, { body: "Are you there?" }));
  expect(screen.getAllByText("Theo Lark: Are you there?")).toHaveLength(1);
  arrive(mine(14, { body: "I am" }));
  expect(screen.queryByText("Ada Moss: I am")).toBeNull();
});
