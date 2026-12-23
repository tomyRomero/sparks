"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/queries/keys";
import { markCachedMessagesRead } from "@/lib/queries/messages";
import { useDocumentVisible } from "@/lib/use-document-visible";

type MarkReadOptions = {
  conversationId: number;
  viewerId: number;
  /** The newest message of theirs that's still unread; null when none is. */
  upTo: number | null;
  /** The reader is where that message is. */
  reached: boolean;
};

/** Marks someone's messages read once the member has them in front of them. */
export function useMarkRead({ conversationId, viewerId, upTo, reached }: MarkReadOptions) {
  const queryClient = useQueryClient();
  const seen = useDocumentVisible() && reached;
  useEffect(() => {
    if (upTo === null || !seen) return;
    api(`/conversations/${conversationId}/read`, { method: "POST", json: { upToMessageId: upTo } })
      .then(() => {
        markCachedMessagesRead(queryClient, {
          conversationId,
          readerId: viewerId,
          upToMessageId: upTo,
          readAt: new Date().toISOString(),
        });
        void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages });
        void queryClient.invalidateQueries({ queryKey: queryKeys.inbox });
      })
      .catch(() => {
        // Stays unread; the next message or visit tries again.
      });
  }, [queryClient, conversationId, viewerId, upTo, seen]);
}
