import type { Metadata } from "next";
import { NewMessageButton } from "@/components/messages/new-message-button";
import { RoomNote } from "@/components/messages/room-note";
import { requireViewer } from "@/lib/auth/viewer";

export const metadata: Metadata = { title: "Messages" };

/** Shown beside the list on a computer. A phone shows only the list. */
export default async function MessagesPage() {
  await requireViewer("/messages");
  return (
    <RoomNote>
      <p>Pick a conversation.</p>
      <NewMessageButton />
    </RoomNote>
  );
}
