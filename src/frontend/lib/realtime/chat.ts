"use client";

import { useEffect, useState } from "react";
import type { Message } from "@/lib/api/types";
import { useLive } from "./live";
import { TYPING_SHOWN_MS } from "./post";

export function useTheirTyping(conversationId: number, theirId: number): boolean {
  const on = useLive()?.on;
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!on) return;
    let quiet: number | undefined;
    const stopTyping = on("Typing", (event) => {
      if (event.conversationId !== conversationId || event.userId !== theirId) return;
      setTyping(true);
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => setTyping(false), TYPING_SHOWN_MS);
    });
    // Their message replaces the dots.
    const stopMessages = on("MessageReceived", (message) => {
      if (message.conversationId === conversationId && message.senderId === theirId) setTyping(false);
    });
    return () => {
      stopTyping();
      stopMessages();
      window.clearTimeout(quiet);
    };
  }, [on, conversationId, theirId]);
  return typing;
}

export function useLatestArrival(conversationId: number, theirId: number): Message | null {
  const on = useLive()?.on;
  const [latest, setLatest] = useState<Message | null>(null);
  useEffect(
    () =>
      on?.("MessageReceived", (message) => {
        if (message.conversationId === conversationId && message.senderId === theirId) setLatest(message);
      }),
    [on, conversationId, theirId],
  );
  return latest;
}
