"use client";

import type { UserSummary } from "@/lib/api/types";
import { messagePreview } from "@/lib/queries/messages";
import { useLatestArrival } from "@/lib/realtime/chat";

export function ChatAnnouncer({ conversationId, other }: { conversationId: number; other: UserSummary }) {
  const latest = useLatestArrival(conversationId, other.id);
  return (
    <p aria-live="polite" className="sr-only">
      {/* The key makes a new element for each message. Without it, the same words twice are read once. */}
      {latest && <span key={latest.id}>{`${other.displayName}: ${messagePreview(latest, 200)}`}</span>}
    </p>
  );
}
