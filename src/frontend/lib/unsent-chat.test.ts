// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { changeUnsentChat, chatKey, type Outgoing, unsentChat } from "./unsent-chat";

const me = 9;
const chat = chatKey(me, 4);

beforeEach(() => {
  window.localStorage.clear();
  vi.resetModules();
});

const outgoing = (key: string, state: Outgoing["state"]): Outgoing => ({ key, body: key, sharedPost: null, state });

/** Loads the module again, as a new page would. */
const afterReload = () => import("./unsent-chat");

describe("an unsent message", () => {
  it("is there after a reload, and one that was being sent can be sent again", async () => {
    changeUnsentChat(chat, () => ({ text: "Half a thought", outbox: [outgoing("Hello", "sending")] }));
    const page = await afterReload();
    expect(page.unsentChat(chat)).toEqual({ text: "Half a thought", outbox: [outgoing("Hello", "failed")] });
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

  it("is empty when what's stored can't be read", async () => {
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
