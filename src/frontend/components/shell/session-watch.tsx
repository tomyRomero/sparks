"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onSessionEnd } from "@/lib/auth/session-end";
import { clearSessionEnded, isWriting, showSessionEnded } from "@/lib/show-error";
import { keepWordsOf } from "@/lib/unsent-words";

/** Turns a member's page into a guest's when their session ends, and says so. */
export function SessionWatch({ viewerId }: { viewerId: number }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => keepWordsOf(viewerId), [viewerId]);

  useEffect(() => {
    clearSessionEnded();
    return onSessionEnd(() => {
      showSessionEnded();
      // The guest's page has no fields, and what they're writing would be gone.
      if (isWriting()) return;
      queryClient.clear();
      router.refresh();
    });
  }, [router, queryClient]);

  return null;
}
