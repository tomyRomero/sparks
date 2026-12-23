"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { deliverUnreached } from "@/lib/queries/outbox";
import { useLiveConnected } from "@/lib/realtime/live";

/** Sends the messages that waited for the connection once it's back, whichever page the member is on by then. */
export function SendUnreached({ viewerId }: { viewerId: number }) {
  const queryClient = useQueryClient();
  const connected = useLiveConnected();
  useEffect(() => {
    if (connected) void deliverUnreached(queryClient, viewerId);
  }, [connected, queryClient, viewerId]);
  return null;
}
