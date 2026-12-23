"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { UserSummary } from "@/lib/api/types";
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

/** Whoever is writing under a spark right now, the latest of them. */
export function useTypingOnPost(postId: number): UserSummary | null {
  const on = useLive()?.on;
  const [writer, setWriter] = useState<UserSummary | null>(null);
  useEffect(() => {
    if (!on) return;
    let quiet: number | undefined;
    const stopTyping = on("PostTyping", (typing) => {
      if (typing.postId !== postId) return;
      setWriter(typing.member);
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => setWriter(null), TYPING_SHOWN_MS);
    });
    // Their words take the dots' place.
    const stopChanges = on("PostChanged", (change) => {
      if (change.postId !== postId) return;
      setWriter((typing) => (change.lastComments.at(-1)?.author.id === typing?.id ? null : typing));
    });
    return () => {
      stopTyping();
      stopChanges();
      window.clearTimeout(quiet);
    };
  }, [on, postId]);
  return writer;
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
