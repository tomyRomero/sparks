"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onSessionEnd } from "@/lib/auth/session-end";
import { clearSessionEnded, isWriting, showSessionEnded } from "@/lib/show-error";

/** Turns a member's page into a guest's when their session ends, and says so. */
export function SessionWatch() {
  const router = useRouter();

  useEffect(() => {
    clearSessionEnded();
    return onSessionEnd(() => {
      showSessionEnded();
      // The guest's page has no boxes to write in, so one with something in it waits.
      if (!isWriting()) router.refresh();
    });
  }, [router]);

  return null;
}
