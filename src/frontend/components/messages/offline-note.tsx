"use client";

import { useEffect, useState } from "react";
import { useOffline } from "@/lib/use-offline";

/** Waits a few seconds first, to ignore short blips. */
export function OfflineNote() {
  const offline = useOffline();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!offline) return;
    const timer = window.setTimeout(() => setShown(true), 3000);
    return () => {
      window.clearTimeout(timer);
      setShown(false);
    };
  }, [offline]);

  return (
    <p role="status" className={shown ? "pb-2 text-fine text-pretty text-soft" : "sr-only"}>
      {shown && "You’re offline. Messages will go out when you’re back."}
    </p>
  );
}
