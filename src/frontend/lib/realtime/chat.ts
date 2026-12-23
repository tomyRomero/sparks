"use client";

import { useEffect, useRef, useState } from "react";
import type { Message } from "@/lib/api/types";
import { useLive } from "./live";
import { TYPING_SHOWN_MS, TYPING_SIGNAL_MS } from "./post";

/** Whether the other person in a conversation is writing. */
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
    // Their words take the dots' place.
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

/** The latest message from someone that arrived with the conversation open. */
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

/** Tells the other person that the member is writing. Call it on every change. */
export function useSignalTypingTo(conversationId: number) {
  const tell = useLive()?.typing;
  const lastSignal = useRef(0);
  return () => {
    if (Date.now() - lastSignal.current < TYPING_SIGNAL_MS) return;
    lastSignal.current = Date.now();
    tell?.(conversationId);
  };
}
