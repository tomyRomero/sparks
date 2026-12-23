"use client";

import { useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { SendIcon } from "@/components/ui/icons";
import { useViewer } from "@/lib/auth/viewer-provider";
import { limits } from "@/lib/limits";
import { showError } from "@/lib/show-error";
import { cn } from "@/lib/utils";

type ReplyFieldProps = {
  /** The field's name for a screen reader; the placeholder says it to everyone else. */
  label: string;
  placeholder: string;
  /** Sends it. When it fails, the words stay in the field and a message says why. */
  onSend: (words: string) => Promise<unknown>;
  onTyping?: () => void;
  className?: string;
};

/** The viewer's face and one line to say something in. The way to send it shows up with the first letter. */
export function ReplyField({ label, placeholder, onSend, onTyping, className }: ReplyFieldProps) {
  const viewer = useViewer();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  if (!viewer) return null;

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const words = text.trim();
    if (!words || sending) return;
    setSending(true);
    try {
      await onSend(words);
      setText("");
    } catch (error) {
      showError(error);
    } finally {
      setSending(false);
      field.current?.focus({ preventScroll: true });
    }
  }

  return (
    <form onSubmit={send} aria-busy={sending} className={cn("flex items-center gap-2", className)}>
      <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={[34, 38]} />
      <div className="flex h-touch min-w-0 flex-1 rounded-full bg-wall field-line">
        <input
          ref={field}
          data-writing
          aria-label={label}
          placeholder={placeholder}
          enterKeyHint="send"
          autoComplete="off"
          maxLength={limits.commentBodyMax}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            onTyping?.();
          }}
          className="min-w-0 flex-1 bg-transparent pl-4 outline-none placeholder:text-soft"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!text.trim() || sending}
          className="grid size-touch shrink-0 place-items-center rounded-full transition duration-200 ease-[cubic-bezier(.3,1.5,.5,1)] disabled:scale-50 disabled:opacity-0"
        >
          <SendIcon className="size-8 rounded-full bg-blue stroke-[2.8] p-1.5 text-on-blue" />
        </button>
      </div>
    </form>
  );
}
