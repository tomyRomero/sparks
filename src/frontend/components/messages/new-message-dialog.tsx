"use client";

import { Dialog } from "@/components/ui/dialog";
import { SpinnerIcon } from "@/components/ui/icons";
import { MemberLine, MemberPicker } from "./member-picker";
import { useOpenChat } from "./use-open-chat";

export function NewMessageDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { opening, openChat } = useOpenChat(() => onOpenChange(false));
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="New message">
      <MemberPicker label="Find someone to write to">
        {(member) => (
          <button
            type="button"
            onClick={() => openChat(member.username)}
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
