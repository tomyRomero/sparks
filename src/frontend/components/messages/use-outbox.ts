"use client";

import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/problem";
import type { Message, SharedSpark } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { addCachedMessage, cachedMessages } from "@/lib/queries/messages";
import { useLiveConnected } from "@/lib/realtime/live";
import { changeUnsentChat, type Outgoing, stillOutgoing, unsentChat, useUnsentChat } from "@/lib/unsent-chat";

type OutboxOptions = {
  /** Where they're kept (chatKey). */
  chat: string;
  conversationId: number;
  viewerId: number;
  messages: Message[];
};

/** Messages on their way: they go one at a time, in order, and one that didn't arrive stays until it does or is removed. */
export function useOutbox({ chat, conversationId, viewerId, messages }: OutboxOptions) {
  const queryClient = useQueryClient();
  const connected = useLiveConnected();
  const { outbox } = useUnsentChat(chat);
  const outgoing = stillOutgoing(outbox, messages, viewerId);

  useEffect(() => {
    if (outgoing !== outbox) changeUnsentChat(chat, () => ({ outbox: outgoing }));
  }, [chat, outbox, outgoing]);

  useEffect(() => {
    if (!connected || !unsentChat(chat).outbox.some((item) => item.state === "unreached")) return;
    // One may have arrived with only the answer lost, and mustn't go twice.
    void queryClient
      .refetchQueries({ queryKey: queryKeys.messages(conversationId) }, { cancelRefetch: false })
      .then(() => {
        changeUnsentChat(chat, ({ outbox: kept }) => ({
          outbox: stillOutgoing(kept, cachedMessages(queryClient, conversationId), viewerId).map((item) =>
            item.state === "unreached" ? { ...item, state: "waiting" } : item,
          ),
        }));
        return deliver(queryClient, chat, conversationId);
      });
  }, [connected, queryClient, chat, conversationId, viewerId]);

  return {
    outgoing,
    connected,
    send(body: string, sharedPost: SharedSpark | null) {
      const after = messages.reduce((newest, message) => Math.max(newest, message.id), 0);
      const item: Outgoing = { key: crypto.randomUUID(), body, sharedPost, after, state: "waiting" };
      changeUnsentChat(chat, (kept) => ({ outbox: [...kept.outbox, item] }));
      void deliver(queryClient, chat, conversationId);
    },
    sendAgain(item: Outgoing) {
      mark(chat, item, "waiting");
      void deliver(queryClient, chat, conversationId);
    },
    remove(item: Outgoing) {
      changeUnsentChat(chat, (kept) => ({ outbox: kept.outbox.filter(({ key }) => key !== item.key) }));
    },
  };
}

function mark(chat: string, item: Outgoing, state: Outgoing["state"]) {
  changeUnsentChat(chat, ({ outbox }) => ({
    outbox: outbox.map((kept) => (kept.key === item.key ? { ...kept, state } : kept)),
  }));
}

/** Sends what's waiting. It carries on when the writer has gone to another page. */
async function deliver(queryClient: QueryClient, chat: string, conversationId: number): Promise<void> {
  const { outbox } = unsentChat(chat);
  const next = outbox.find((item) => item.state === "waiting");
  if (!next || outbox.some((item) => item.state === "sending")) return;

  mark(chat, next, "sending");
  try {
    const message = await api<Message>(`/conversations/${conversationId}/messages`, {
      method: "POST",
      json: { body: next.body, sharedPostId: next.sharedPost?.id },
    });
    addCachedMessage(queryClient, message);
    changeUnsentChat(chat, (kept) => ({
      outbox: kept.outbox
        .filter((item) => item.key !== next.key)
        // The rest come after this one, however alike they are.
        .map((item) => ({ ...item, after: Math.max(item.after, message.id) })),
    }));
    void queryClient.invalidateQueries({ queryKey: queryKeys.inbox });
  } catch (error) {
    mark(chat, next, error instanceof ApiError ? "failed" : "unreached");
  }
  return deliver(queryClient, chat, conversationId);
}
