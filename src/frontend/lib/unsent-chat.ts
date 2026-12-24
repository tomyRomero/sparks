import { useSyncExternalStore } from "react";
import type { Message, SharedSpark } from "@/lib/api/types";
import { forgetKept, keptUnder, onKeptElsewhere } from "@/lib/local-storage";

export type Outgoing = {
  /** Lets the API post it once, however often it's sent. */
  key: string;
  body: string;
  sharedPost: SharedSpark | null;
  /** `unreached` goes again by itself once the connection is back. */
  state: "waiting" | "sending" | "failed" | "unreached";
};

/** The message in the box, and those on their way. */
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

export function useUnsentChat(key: string): UnsentChat {
  return useSyncExternalStore(
    watch,
    () => unsentChat(key),
    () => nothing,
  );
}

// Shows what other tabs write and send.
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

/** Conversations with a message that's waiting for the connection. */
export function unreachedIn(viewerId: number, some: (item: Outgoing) => boolean): number[] {
  const theirs = `${PREFIX}${viewerId}:`;
  return Array.from(chats)
    .filter(
      ([key, { outbox }]) => key.startsWith(theirs) && outbox.some((item) => item.state === "unreached" && some(item)),
    )
    .map(([key]) => Number(key.slice(theirs.length)));
}

const isEmpty = ({ text, outbox }: UnsentChat) => text === "" && outbox.length === 0;

export const hasUnsentChats = () =>
  keptUnder(PREFIX).length > 0 || Array.from(chats.values()).some((chat) => !isEmpty(chat));

export function forgetUnsentChats() {
  chats.clear();
  keptUnder(PREFIX).forEach(forgetKept);
}

/** Whatever was sending these went with the last page. They count as failed. */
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

export function withoutDelivered(outbox: Outgoing[], messages: Message[]): Outgoing[] {
  const left = outbox.filter(({ key }) => !messages.some((message) => message.key === key));
  return left.length === outbox.length ? outbox : left;
}
