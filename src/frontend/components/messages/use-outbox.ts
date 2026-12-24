"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { Message, SharedSpark } from "@/lib/api/types";
import { isSentElsewhere, sendFromHere } from "@/lib/queries/outbox";
import { changeUnsentChat, chatKey, type Outgoing, withoutDelivered, useUnsentChat } from "@/lib/unsent-chat";
import { useOnline } from "./use-online";

type OutboxOptions = { conversationId: number; viewerId: number; messages: Message[] };

/** Sent one at a time, in order. One that fails stays until it's sent again or removed. */
export function useOutbox({ conversationId, viewerId, messages }: OutboxOptions) {
  const queryClient = useQueryClient();
  const online = useOnline();
  const chat = chatKey(viewerId, conversationId);
  const { outbox } = useUnsentChat(chat);
  const outgoing = withoutDelivered(outbox, messages);

  useEffect(() => {
    // The other tab removes what it sent, and may have added more since this one heard of it.
    if (outgoing === outbox || outbox.some(isSentElsewhere)) return;
    changeUnsentChat(chat, (kept) => ({ outbox: withoutDelivered(kept.outbox, messages) }));
  }, [chat, outbox, outgoing, messages]);

  return {
    outgoing,
    online,
    send(body: string, sharedPost: SharedSpark | null) {
      const item: Outgoing = { key: crypto.randomUUID(), body, sharedPost, state: "waiting" };
      changeUnsentChat(chat, (kept) => ({ outbox: [...kept.outbox, item] }));
      sendFromHere(queryClient, viewerId, conversationId, item.key);
    },
    sendAgain: ({ key }: Outgoing) => sendFromHere(queryClient, viewerId, conversationId, key),
    remove({ key }: Outgoing) {
      changeUnsentChat(chat, (kept) => ({ outbox: kept.outbox.filter((item) => item.key !== key) }));
    },
  };
}
