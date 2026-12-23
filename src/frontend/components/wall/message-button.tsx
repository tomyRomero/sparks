"use client";

import { useRouter } from "next/navigation";
import { useOpenChat } from "@/components/messages/use-open-chat";
import { Button } from "@/components/ui/button";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";

/** Opens the talk with a member. A guest is sent to sign in and back. */
export function MessageButton({ username, signedIn }: { username: string; signedIn: boolean }) {
  const router = useRouter();
  const { opening, openChat } = useOpenChat();
  const busy = opening !== null;
  return (
    <Button
      variant="secondary"
      onClick={() => (signedIn ? openChat(username) : router.push(signInHref(here())))}
      disabled={busy}
      aria-busy={busy}
    >
      Message
    </Button>
  );
}
