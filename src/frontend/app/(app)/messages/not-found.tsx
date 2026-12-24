import Link from "next/link";
import { RoomNote } from "@/components/messages/room-note";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";

export default function ConversationNotFound() {
  return (
    <RoomNote>
      <Empty
        as="h2"
        line="No such conversation."
        hint="It doesn’t exist, or it isn’t yours."
        action={
          <Button asChild>
            <Link href="/messages">Back to messages</Link>
          </Button>
        }
        className="pt-0 text-ink wide:pt-0"
      />
    </RoomNote>
  );
}
