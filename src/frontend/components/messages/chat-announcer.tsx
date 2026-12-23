"use client";

import type { UserSummary } from "@/lib/api/types";
import { messagePreview } from "@/lib/queries/messages";
import { useLatestArrival } from "@/lib/realtime/chat";

/** Tells a screen reader what just arrived, once. */
export function ChatAnnouncer({ conversationId, other }: { conversationId: number; other: UserSummary }) {
  const latest = useLatestArrival(conversationId, other.id);
  return (
    <p aria-live="polite" className="sr-only">
      {/* A new element each time, so the same words twice are still news. */}
      {latest && <span key={latest.id}>{`${other.displayName}: ${messagePreview(latest, 200)}`}</span>}
    </p>
  );
}
