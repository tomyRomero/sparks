"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { deliverUnreached } from "@/lib/queries/outbox";
import { useOnline } from "./use-online";

/** Sits on every page and sends waiting messages as soon as the connection is back. */
export function SendUnreached({ viewerId }: { viewerId: number }) {
  const queryClient = useQueryClient();
  const online = useOnline();
  useEffect(() => {
    if (online) deliverUnreached(queryClient, viewerId);
  }, [online, queryClient, viewerId]);
  return null;
}
