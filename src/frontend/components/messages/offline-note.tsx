"use client";

import { useEffect, useState } from "react";

/** Says so once the connection has been down for a few seconds, not on every blip. */
export function OfflineNote({ connected }: { connected: boolean }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (connected) return;
    const timer = window.setTimeout(() => setShown(true), 3000);
    return () => {
      window.clearTimeout(timer);
      setShown(false);
    };
  }, [connected]);

  return (
    <p role="status" className={shown ? "pb-2 text-fine text-pretty text-soft" : "sr-only"}>
      {shown && "You’re offline. Messages will go out when you’re back."}
    </p>
  );
}
