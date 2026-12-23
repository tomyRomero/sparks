"use client";

import { type RefObject, useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Post, UserSummary } from "@/lib/api/types";
import { useLive } from "./live";

/** Keeps a spark's likes, comments and typing coming while `shown` is near the screen, or while mounted without it. */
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

/** A little longer than the gap between signals (TYPING_SIGNAL_MS), so the dots don't blink. */
export const TYPING_SHOWN_MS = 5000;

/** Whoever is writing under a spark right now, the latest of them, until what they said takes the dots' place. */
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

/** How often someone's typing is signalled while they type. */
export const TYPING_SIGNAL_MS = 3000;

/** Tells whoever has the spark on screen that the member is writing under it. Call it on every change. */
export function useSignalTyping(postId: number) {
  const tell = useLive()?.typingOnPost;
  const lastSignal = useRef(0);
  return useCallback(() => {
    if (Date.now() - lastSignal.current < TYPING_SIGNAL_MS) return;
    lastSignal.current = Date.now();
    tell?.(postId);
  }, [tell, postId]);
}
