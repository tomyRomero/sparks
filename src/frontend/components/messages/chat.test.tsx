// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Conversation, Message } from "@/lib/api/types";
import { onSessionEnd } from "@/lib/auth/session-end";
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
const latest = "GET /conversations/4/messages";
const read = "POST /conversations/4/read";
const earlier = "GET /conversations/4/messages?cursor=10";

type Open = { messages?: Message[]; more?: boolean; answers?: Parameters<typeof stubApi>[0] };

/** A conversation, newest message first, as its page opens it. */
function open({ messages = [mine(12), theirs(11), mine(10)], more = false, answers = {} }: Open = {}) {
  const nextCursor = more ? 10 : null;
  const said = [...messages];
  const calls = stubApi({
    "GET /presence?ids=2": [{ userId: theo.id, online: true, lastSeenAt: null }],
    [read]: () => new Response(null, { status: 204 }),
    [latest]: () => ({ items: said, nextCursor }),
    ...answers,
    [send]: async () => {
      const answer = answers[send];
      const sent = typeof answer === "function" ? await answer() : answer;
      if (!(sent instanceof Response) && !said.some(({ id }) => id === (sent as Message).id))
        said.unshift(sent as Message);
      return sent;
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
    /** The live connection is back, and lists catch up. */
    reconnect() {
      act(() => live.current.connect(true));
      void queryClient.invalidateQueries({ queryKey: queryKeys.allMessages });
    },
    /** They're on another page of the site. */
    goElsewhere: () => page.rerender(at(false)),
    scrollTo(top: number) {
      words.scrollTop = top;
      fireEvent.scroll(words);
    },
    /** What the live connection does when someone says something. */
    arrive(message: Message) {
      act(() => {
        layout.words += 100;
        said.unshift(message);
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

it("says that earlier messages are loading, and when they don't come", async () => {
  const before = later();
  open({ more: true, answers: { [earlier]: before.answer } });
  await screen.findByText("Loading earlier messages", { selector: "[role=status]" });
  before.give(new Response("{}", { status: 500 }));
  await screen.findByText("Earlier messages didn’t load", { selector: "[role=status]" });
  expect(screen.getByRole("button", { name: "Earlier messages didn’t load. Try again" })).toBeTruthy();
});

describe("a conversation opened again", () => {
  it("has what was said since its page was made", async () => {
    open({ answers: { [latest]: { items: [theirs(13), mine(12)], nextCursor: null } } });
    expect(await screen.findByText("Message 13")).toBeTruthy();
  });

  it("keeps what is said, and what is read, while earlier messages load", async () => {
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

  it("isn't mistaken for the same words sent just before it", async () => {
    const [first, second] = [later(), later()];
    let sent = 0;
    const { arrive } = open({ answers: { [send]: () => (sent++ === 0 ? first.answer() : second.answer()) } });
    say("Ha");
    say("Ha");
    arrive(mine(13, { body: "Ha", readAt: null }));
    await settled();
    expect(screen.getAllByText("Ha")).toHaveLength(2);
    first.give(mine(13, { body: "Ha", readAt: null }));
    second.give(mine(14, { body: "Ha", readAt: null }));
    await waitFor(() => expect(screen.queryByText("Sending…")).toBeNull());
    expect(sent).toBe(2);
    expect(screen.getAllByText("Ha")).toHaveLength(2);
  });

  describe("without a connection", () => {
    /** Someone writes from a tunnel; `up` brings the API back. */
    async function sayOffline(answers: Open["answers"] = {}) {
      let there = false;
      const outOfReach = () => Promise.reject(new TypeError("Failed to fetch"));
      const page = open({
        answers: { [send]: () => (there ? mine(13, { body: "From a tunnel" }) : outOfReach()), ...answers },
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

    it("goes when it's back", async () => {
      const { up, sends } = await sayOffline();
      up();
      await waitFor(() => expect(screen.queryByText("Not sent yet.")).toBeNull());
      expect(sends()).toBe(2);
      expect(screen.getAllByText("From a tunnel")).toHaveLength(1);
    });

    it("goes after a drop too short for the live connection to notice", async () => {
      const network = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      let there = false;
      const { calls } = open({
        answers: {
          [send]: () =>
            there ? mine(13, { body: "From a tunnel" }) : Promise.reject(new TypeError("Failed to fetch")),
        },
      });
      say("From a tunnel");
      await screen.findByText("Not sent yet.");

      there = true;
      network.mockReturnValue(true);
      act(() => void window.dispatchEvent(new Event("online")));
      await waitFor(() => expect(screen.queryByText("Not sent yet.")).toBeNull());
      expect(calls.filter((call) => call === send)).toHaveLength(2);
      expect(screen.getAllByText("From a tunnel")).toHaveLength(1);
    });

    it("goes wherever they are by then", async () => {
      const { goElsewhere, up, sends } = await sayOffline();
      goElsewhere();
      up();
      await waitFor(() => expect(sends()).toBe(2));
      await waitFor(() => expect(unsentChat(chatKey(sampleViewer.id, 4)).outbox).toEqual([]));
    });

    it("doesn't go twice when only the answer was lost", async () => {
      const arrived = { items: [mine(13, { body: "From a tunnel" })], nextCursor: null };
      let known = false;
      const { up, sends } = await sayOffline({ [latest]: () => (known ? arrived : { items: [], nextCursor: null }) });
      known = true;
      up();
      await waitFor(() => expect(screen.queryByText("Not sent yet.")).toBeNull());
      await settled();
      expect(sends()).toBe(1);
      expect(screen.getAllByText("From a tunnel")).toHaveLength(1);
    });

    it("stays when nobody can say whether it arrived", async () => {
      const { up, sends } = await sayOffline({ [latest]: () => new Response("{}", { status: 503 }) });
      up();
      await settled();
      expect(sends()).toBe(1);
      expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    });
  });
});

describe("the same conversation in another tab", () => {
  const chat = chatKey(sampleViewer.id, 4);
  const there = (state: Outgoing["state"], body = "From the other tab"): Outgoing => ({
    key: body,
    body,
    sharedPost: null,
    after: 12,
    state,
  });
  const elsewhere = (value: object | null) => act(() => inAnotherTab(chat, value));

  it("sends its own messages, which show here on their way", async () => {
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

  it("takes out what it sent itself, so this one never overwrites what it's still sending", async () => {
    const { arrive } = open();
    elsewhere({ text: "", outbox: [there("sending")] });
    arrive(mine(13, { body: "From the other tab" }));
    await waitFor(() => expect(screen.queryByText("Sending…")).toBeNull());
    expect(screen.getAllByText("From the other tab")).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(chat)!).outbox).toHaveLength(1);
  });

  it("sends what waited for the connection there", async () => {
    const { calls, reconnect } = open({ answers: { [send]: mine(13) } });
    act(() => live.current.connect(false));
    elsewhere({ text: "", outbox: [there("unreached")] });
    reconnect();
    await settled();
    expect(calls).not.toContain(send);
    // That tab may be gone by now.
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("has nothing to bring back once they've signed out there", () => {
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
