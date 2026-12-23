import { useSyncExternalStore } from "react";
import type { Message, SharedSpark } from "@/lib/api/types";
import { forgetKept, keptUnder, onKeptElsewhere } from "@/lib/kept";

/** A message on its way. */
export type Outgoing = {
  key: string;
  body: string;
  sharedPost: SharedSpark | null;
  /** The newest message there was when it was written; the API's copy of it comes later. */
  after: number;
  /** `unreached`: the API never answered, so it goes again by itself once the connection is back. */
  state: "waiting" | "sending" | "failed" | "unreached";
};

/** What a member wrote in a conversation that hasn't got across: the message in the box, and those on their way. */
export type UnsentChat = { text: string; outbox: Outgoing[] };

const PREFIX = "sparks:chat:";
const nothing: UnsentChat = { text: "", outbox: [] };

export const chatKey = (viewerId: number, conversationId: number) => `${PREFIX}${viewerId}:${conversationId}`;

const chats = new Map<string, UnsentChat>();
const watchers = new Set<() => void>();

function watch(tell: () => void) {
  watchers.add(tell);
  return () => watchers.delete(tell);
}

/** Kept in this browser until it's sent, whether the writer leaves, reloads or has to sign in again. */
export function useUnsentChat(key: string): UnsentChat {
  return useSyncExternalStore(
    watch,
    () => unsentChat(key),
    () => nothing,
  );
}

// Another tab's words and messages show here as they are there: whatever it's sending is its own to send.
if (typeof window !== "undefined") {
  onKeptElsewhere((key, value) => {
    if (!key.startsWith(PREFIX)) return;
    chats.set(key, read(value));
    watchers.forEach((tell) => tell());
  });
}

export function unsentChat(key: string): UnsentChat {
  let chat = chats.get(key);
  if (!chat) {
    chat = stored(key);
    chats.set(key, chat);
  }
  return chat;
}

export function changeUnsentChat(key: string, change: (chat: UnsentChat) => Partial<UnsentChat>) {
  const before = unsentChat(key);
  const chat = { ...before, ...change(before) };
  chats.set(key, chat);
  try {
    if (isEmpty(chat)) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(chat));
  } catch {
    // Storage is full or blocked, so it lasts as long as the page does.
  }
  watchers.forEach((tell) => tell());
}

/** The conversations where some of a member's messages are waiting for the connection. */
export function unreachedIn(viewerId: number, some: (item: Outgoing) => boolean): number[] {
  const theirs = `${PREFIX}${viewerId}:`;
  return Array.from(chats)
    .filter(
      ([key, { outbox }]) => key.startsWith(theirs) && outbox.some((item) => item.state === "unreached" && some(item)),
    )
    .map(([key]) => Number(key.slice(theirs.length)));
}

const isEmpty = ({ text, outbox }: UnsentChat) => text === "" && outbox.length === 0;

/** Whether anything is waiting to be sent, in this browser or only on this page. */
export const hasUnsentChats = () =>
  keptUnder(PREFIX).length > 0 || Array.from(chats.values()).some((chat) => !isEmpty(chat));

/** Every member's unsent messages in this browser, for signing out. */
export function forgetUnsentChats() {
  chats.clear();
  keptUnder(PREFIX).forEach(forgetKept);
}

/** What a page that has just loaded finds. Whatever was sending the messages went with the page it was on. */
function stored(key: string): UnsentChat {
  try {
    const { text, outbox } = read(window.localStorage.getItem(key));
    return { text, outbox: outbox.map((item) => ({ ...item, state: "failed" })) };
  } catch {
    return nothing;
  }
}

function read(value: string | null): UnsentChat {
  try {
    const kept = JSON.parse(value ?? "null") as Partial<UnsentChat> | null;
    return { text: typeof kept?.text === "string" ? kept.text : "", outbox: kept?.outbox ?? [] };
  } catch {
    return nothing;
  }
}

/** What's left of an outbox: each message is taken out by the first one like it that arrived after it was written. */
export function stillOutgoing(outbox: Outgoing[], messages: Message[], viewerId: number): Outgoing[] {
  if (outbox.length === 0) return outbox;
  return messages
    .filter((message) => message.senderId === viewerId)
    .toSorted((a, b) => a.id - b.id)
    .reduce((left, message) => {
      const sent = left.find((item) => message.id > item.after && isCopy(message, item));
      return sent ? withoutSent(left, sent.key, message) : left;
    }, outbox);
}

/** Takes out a message that arrived. Any others like it are still to come, so what arrived isn't one of them. */
export function withoutSent(outbox: Outgoing[], key: string, message: Message): Outgoing[] {
  return outbox
    .filter((item) => item.key !== key)
    .map((item) => (isCopy(message, item) ? { ...item, after: Math.max(item.after, message.id) } : item));
}

const isCopy = (message: Message, item: Outgoing) =>
  message.body === item.body && (message.sharedPost?.id ?? null) === (item.sharedPost?.id ?? null);
