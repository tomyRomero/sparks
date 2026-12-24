"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { readActivityFilter } from "@/lib/activity";
import { markAllActivityRead } from "@/lib/queries/activity";
import { useUnreadActivity } from "@/lib/queries/unread";
import { showError } from "@/lib/show-error";

/** Shown while anything is unread: activity that arrived live while the page was open. */
export function MarkAllRead() {
  const queryClient = useQueryClient();
  const unread = useUnreadActivity(true);
  const filter = readActivityFilter(useSearchParams());
  const [marking, setMarking] = useState(false);
  // Under a filter it would mark things that aren't on screen.
  if (!unread || filter) return null;

  async function markAll() {
    setMarking(true);
    try {
      await markAllActivityRead(queryClient);
    } catch (error) {
      showError(error);
    } finally {
      setMarking(false);
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => void markAll()}
      disabled={marking}
      aria-busy={marking}
      className="px-0 text-blue not-disabled:hover:text-blue"
    >
      Mark all read
    </Button>
  );
}
