"use client";

import { LocalTime } from "@/components/ui/local-time";
import { usePresence } from "@/lib/queries/presence";

export function PresenceLine({ userId }: { userId: number }) {
  const presence = usePresence([userId])?.get(userId);
  if (!presence) return null;
  if (presence.online) {
    return (
      <p className="mt-1 flex items-center gap-1.5 font-mono text-[11.5px] text-success">
        <span aria-hidden className="size-2 rounded-full bg-online" />
        Online
      </p>
    );
  }
  return presence.lastSeenAt ? (
    <p className="mt-1 font-mono text-[11.5px] text-muted">
      <LocalTime at={presence.lastSeenAt} format="active" />
    </p>
  ) : null;
}
