"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { SpinnerIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import type { Conversation } from "@/lib/api/types";
import { showError } from "@/lib/show-error";
import { MemberLine, MemberPicker } from "./member-picker";

export function NewMessageDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);

  async function start(username: string) {
    setOpening(username);
    try {
      const conversation = await api<Conversation>("/conversations", { method: "POST", json: { username } });
      onOpenChange(false);
      router.push(`/messages/${conversation.id}`);
    } catch (error) {
      showError(error);
    } finally {
      setOpening(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="New message">
      <MemberPicker label="Find someone to write to">
        {(member) => (
          <button
            type="button"
            onClick={() => start(member.username)}
            disabled={opening !== null}
            aria-busy={opening === member.username}
            className="block w-full disabled:opacity-60"
          >
            <MemberLine member={member}>
              {opening === member.username && <SpinnerIcon className="size-5 animate-spin text-soft" />}
            </MemberLine>
          </button>
        )}
      </MemberPicker>
    </Dialog>
  );
}
