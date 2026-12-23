"use client";

import { RoomNote } from "@/components/messages/room-note";
import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

export default function MessagesError({ retry }: ErrorPageProps) {
  return (
    <RoomNote>
      <LoadError as="h2" title="This conversation didn’t load." retry={retry} className="text-ink" />
    </RoomNote>
  );
}
