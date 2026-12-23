// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Message } from "@/lib/api/types";
import { changeUnsentChat, chatKey, type Outgoing, stillOutgoing, unsentChat } from "./unsent-chat";

const me = 9;
const chat = chatKey(me, 4);

beforeEach(() => {
  window.localStorage.clear();
  vi.resetModules();
});

const outgoing = (key: string, changes: Partial<Outgoing> = {}): Outgoing => ({
  key,
  body: key,
  sharedPost: null,
  after: 10,
  state: "waiting",
  ...changes,
});

const message = (id: number, body: string, senderId = me): Message => ({
  id,
  conversationId: 4,
  senderId,
  body,
  sharedPost: null,
  createdAt: "2026-09-30T12:00:00Z",
  readAt: null,
});

/** The same module as a page that has just loaded has it. */
const afterReload = () => import("./unsent-chat");

describe("what's kept", () => {
  it("is there after a reload, with what was on its way waiting to be sent again", async () => {
    changeUnsentChat(chat, () => ({ text: "Half a thought", outbox: [outgoing("Hello", { state: "sending" })] }));
    const page = await afterReload();
    expect(page.unsentChat(chat)).toEqual({ text: "Half a thought", outbox: [outgoing("Hello", { state: "failed" })] });
    expect(page.unsentChat(page.chatKey(me, 5)).text).toBe("");
    expect(page.unsentChat(page.chatKey(8, 4)).text).toBe("");
  });

  it("goes when it's sent or its writer signs out", async () => {
    changeUnsentChat(chat, () => ({ text: "Half a thought", outbox: [] }));
    changeUnsentChat(chat, () => ({ text: "" }));
    expect(window.localStorage).toHaveLength(0);

    const page = await afterReload();
    page.changeUnsentChat(chat, () => ({ text: "Half a thought" }));
    page.forgetUnsentChats();
    expect(page.unsentChat(chat).text).toBe("");
    expect(window.localStorage).toHaveLength(0);
  });

  it("is nothing when what's stored doesn't read as a chat", async () => {
    window.localStorage.setItem(chat, "not a chat");
    expect((await afterReload()).unsentChat(chat)).toEqual({ text: "", outbox: [] });
  });

  it("lasts as long as the page where storage is blocked", () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    changeUnsentChat(chat, () => ({ text: "Half a thought" }));
    expect(unsentChat(chat).text).toBe("Half a thought");
    blocked.mockRestore();
  });
});

describe("what's still on its way", () => {
  it("is all of it until a copy arrives that's newer than when it was written", () => {
    const outbox = [outgoing("Hello")];
    expect(stillOutgoing(outbox, [message(9, "Hello"), message(11, "Hello", 2), message(12, "Hi")], me)).toBe(outbox);
    expect(stillOutgoing(outbox, [message(11, "Hello")], me)).toEqual([]);
  });

  it("takes one out for each that arrived, when two are alike", () => {
    const [first, second] = [outgoing("1", { body: "Ha" }), outgoing("2", { body: "Ha" })];
    const left = stillOutgoing([first, second], [message(11, "Ha")], me);
    expect(left).toEqual([{ ...second, after: 11 }]);
    expect(stillOutgoing(left, [message(11, "Ha")], me)).toBe(left);
    expect(stillOutgoing(left, [message(11, "Ha"), message(12, "Ha")], me)).toEqual([]);
  });

  it("still finds an earlier one that arrived unseen", () => {
    const [lost, next] = [outgoing("Lost", { state: "unreached" }), outgoing("Next")];
    const left = stillOutgoing([lost, next], [message(12, "Next")], me);
    expect(stillOutgoing(left, [message(11, "Lost"), message(12, "Next")], me)).toEqual([]);
  });
});
