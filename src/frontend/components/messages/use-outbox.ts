"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { Message, SharedSpark } from "@/lib/api/types";
import { isSentElsewhere, sendFromHere } from "@/lib/queries/outbox";
import { useLiveConnected } from "@/lib/realtime/live";
import { changeUnsentChat, chatKey, type Outgoing, stillOutgoing, useUnsentChat } from "@/lib/unsent-chat";

type OutboxOptions = { conversationId: number; viewerId: number; messages: Message[] };

/** Messages on their way: they go one at a time, in order, and one that didn't arrive stays until it does or is removed. */
export function useOutbox({ conversationId, viewerId, messages }: OutboxOptions) {
  const queryClient = useQueryClient();
  const connected = useLiveConnected();
  const chat = chatKey(viewerId, conversationId);
  const { outbox } = useUnsentChat(chat);
  const outgoing = stillOutgoing(outbox, messages, viewerId);

  useEffect(() => {
    // The other tab takes out what it sent, and may have written more since this one heard of it.
    if (outgoing === outbox || outbox.some(isSentElsewhere)) return;
    changeUnsentChat(chat, (kept) => ({ outbox: stillOutgoing(kept.outbox, messages, viewerId) }));
  }, [chat, outbox, outgoing, messages, viewerId]);

  return {
    outgoing,
    connected,
    send(body: string, sharedPost: SharedSpark | null) {
      const after = messages.reduce((newest, message) => Math.max(newest, message.id), 0);
      const item: Outgoing = { key: crypto.randomUUID(), body, sharedPost, after, state: "waiting" };
      changeUnsentChat(chat, (kept) => ({ outbox: [...kept.outbox, item] }));
      sendFromHere(queryClient, viewerId, conversationId, item.key);
    },
    sendAgain: ({ key }: Outgoing) => sendFromHere(queryClient, viewerId, conversationId, key),
    remove({ key }: Outgoing) {
      changeUnsentChat(chat, (kept) => ({ outbox: kept.outbox.filter((item) => item.key !== key) }));
    },
  };
}
