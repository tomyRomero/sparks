"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import type { Conversation } from "@/lib/api/types";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";
import { showError } from "@/lib/show-error";

/** Opens the talk with a member, starting one if there's none. A guest is sent to sign in and back. */
export function MessageButton({ username, signedIn }: { username: string; signedIn: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function open() {
    if (!signedIn) return router.push(signInHref(here()));
    startTransition(async () => {
      try {
        const conversation = await api<Conversation>("/conversations", { method: "POST", json: { username } });
        router.push(`/messages/${conversation.id}`);
      } catch (error) {
        showError(error);
      }
    });
  }

  return (
    <Button variant="secondary" onClick={open} disabled={pending} aria-busy={pending}>
      Message
    </Button>
  );
}
