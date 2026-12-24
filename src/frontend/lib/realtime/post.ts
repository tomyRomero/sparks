"use client";

import { type RefObject, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Post, UserSummary } from "@/lib/api/types";
import { useLive } from "./live";

/** Watches while `shown` is near the screen, or while mounted without it. */
export function useWatchPost(postId: number, shown?: RefObject<HTMLElement | null>) {
  const watch = useLive()?.watchPost;
  useEffect(() => {
    if (!watch) return;
    const element = shown?.current;
    if (!element) return watch(postId);

    let stop: (() => void) | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) stop ??= watch(postId);
        else {
          stop?.();
          stop = undefined;
        }
      },
      { rootMargin: "50%" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      stop?.();
    };
  }, [watch, postId, shown]);
}

/** A little longer than TYPING_SIGNAL_MS, or the dots would blink. */
export const TYPING_SHOWN_MS = 5000;

/** The latest to write, until their comment arrives. */
export function useTypingOnPost({ id: postId, lastComments }: Post): UserSummary | null {
  const on = useLive()?.on;
  const [writing, setWriting] = useState<{ member: UserSummary; after: number } | null>(null);
  const startWriting = useEffectEvent((member: UserSummary) =>
    setWriting({ member, after: lastComments.at(-1)?.id ?? 0 }),
  );
  useEffect(() => {
    if (!on) return;
    let quiet: number | undefined;
    const stopTyping = on("PostTyping", (typing) => {
      if (typing.postId !== postId) return;
      startWriting(typing.member);
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => setWriting(null), TYPING_SHOWN_MS);
    });
    return () => {
      stopTyping();
      window.clearTimeout(quiet);
    };
  }, [on, postId]);

  if (!writing) return null;
  const { member, after } = writing;
  return lastComments.some(({ id, author }) => id > after && author.id === member.id) ? null : member;
}

const TYPING_SIGNAL_MS = 3000;

/** Call it on every change; it sends every few seconds at most. */
export function useSignalTyping(signal: "typing" | "typingOnPost", id: number) {
  const tell = useLive()?.[signal];
  const lastSignal = useRef(0);
  return useCallback(() => {
    if (Date.now() - lastSignal.current < TYPING_SIGNAL_MS) return;
    lastSignal.current = Date.now();
    tell?.(id);
  }, [tell, id]);
}
