import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem";
import type { CursorPage, Message } from "@/lib/api/types";
import {
  changeUnsentChat,
  chatKey,
  type Outgoing,
  stillOutgoing,
  unreachedIn,
  unsentChat,
  withoutSent,
} from "@/lib/unsent-chat";
import { queryKeys } from "./keys";
import { addCachedMessage } from "./messages";

/** The messages this tab sends: those written in it, and those sent again from it. Another tab sends its own. */
const ours = new Set<string>();
const isOurs = ({ key }: Outgoing) => ours.has(key);

/** Whether another tab has a message in hand. One that failed is anyone's to send again or take out. */
export const isSentElsewhere = (item: Outgoing) => !isOurs(item) && item.state !== "failed";

/** Sends a message that's in the outbox, after any before it. */
export function sendFromHere(queryClient: QueryClient, viewerId: number, conversationId: number, key: string) {
  ours.add(key);
  markOutgoing(chatKey(viewerId, conversationId), key, "waiting");
  void deliver(queryClient, viewerId, conversationId);
}

function markOutgoing(chat: string, key: string, state: Outgoing["state"]) {
  changeUnsentChat(chat, ({ outbox }) => ({
    outbox: outbox.map((item) => (item.key === key ? { ...item, state } : item)),
  }));
}

/** Sends what's waiting in a conversation, one at a time. It carries on when the writer has gone to another page. */
async function deliver(queryClient: QueryClient, viewerId: number, conversationId: number): Promise<void> {
  const chat = chatKey(viewerId, conversationId);
  const outbox = unsentChat(chat).outbox.filter(isOurs);
  const next = outbox.find((item) => item.state === "waiting");
  if (!next || outbox.some((item) => item.state === "sending")) return;

  markOutgoing(chat, next.key, "sending");
  try {
    const message = await api<Message>(`/conversations/${conversationId}/messages`, {
      method: "POST",
      json: { body: next.body, sharedPostId: next.sharedPost?.id },
    });
    addCachedMessage(queryClient, message);
    changeUnsentChat(chat, (kept) => ({ outbox: withoutSent(kept.outbox, next.key, message) }));
    void queryClient.invalidateQueries({ queryKey: queryKeys.inbox });
  } catch (error) {
    markOutgoing(chat, next.key, error instanceof ApiError ? "failed" : "unreached");
  }
  return deliver(queryClient, viewerId, conversationId);
}

/**
 * Sends what never reached the API, in every conversation. One may have
 * arrived with only the answer lost and mustn't go twice, so nothing goes
 * until the API has said what's there.
 */
export async function deliverUnreached(queryClient: QueryClient, viewerId: number) {
  const sending = unreachedIn(viewerId, isOurs).map(async (conversationId) => {
    const latest = await api<CursorPage<Message>>(`/conversations/${conversationId}/messages`);
    changeUnsentChat(chatKey(viewerId, conversationId), ({ outbox }) => ({
      outbox: stillOutgoing(outbox, latest.items, viewerId).map((item) =>
        item.state === "unreached" && isOurs(item) ? { ...item, state: "waiting" } : item,
      ),
    }));
    await deliver(queryClient, viewerId, conversationId);
  });
  await Promise.allSettled(sending);
}
