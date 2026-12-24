import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem";
import type { Message } from "@/lib/api/types";
import { changeUnsentChat, chatKey, type Outgoing, unreachedIn, unsentChat } from "@/lib/unsent-chat";
import { queryKeys } from "./keys";
import { addCachedMessage } from "./messages";

/** Keys of the messages this tab sends. Another tab sends its own. */
const ours = new Set<string>();
const isOurs = ({ key }: Outgoing) => ours.has(key);

/** One that failed can be sent again or removed from any tab. */
export const isSentElsewhere = (item: Outgoing) => !isOurs(item) && item.state !== "failed";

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

/** One at a time, in order. It goes on when the writer has left the page. */
async function deliver(queryClient: QueryClient, viewerId: number, conversationId: number): Promise<void> {
  const chat = chatKey(viewerId, conversationId);
  const outbox = unsentChat(chat).outbox.filter(isOurs);
  const next = outbox.find((item) => item.state === "waiting");
  if (!next || outbox.some((item) => item.state === "sending")) return;

  markOutgoing(chat, next.key, "sending");
  try {
    const message = await api<Message>(`/conversations/${conversationId}/messages`, {
      method: "POST",
      json: { key: next.key, body: next.body, sharedPostId: next.sharedPost?.id },
    });
    addCachedMessage(queryClient, message);
    changeUnsentChat(chat, (kept) => ({ outbox: kept.outbox.filter(({ key }) => key !== next.key) }));
    void queryClient.invalidateQueries({ queryKey: queryKeys.inbox });
  } catch (error) {
    markOutgoing(chat, next.key, error instanceof ApiError ? "failed" : "unreached");
  }
  return deliver(queryClient, viewerId, conversationId);
}

export function deliverUnreached(queryClient: QueryClient, viewerId: number) {
  for (const conversationId of unreachedIn(viewerId, isOurs)) {
    changeUnsentChat(chatKey(viewerId, conversationId), ({ outbox }) => ({
      outbox: outbox.map((item) => (item.state === "unreached" && isOurs(item) ? { ...item, state: "waiting" } : item)),
    }));
    void deliver(queryClient, viewerId, conversationId);
  }
}
