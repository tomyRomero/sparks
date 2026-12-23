"use client";

import { useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { useDiscard } from "@/components/ui/discard";
import { SendIcon } from "@/components/ui/icons";
import { useViewer } from "@/lib/auth/viewer-provider";
import { limits } from "@/lib/limits";
import { showError } from "@/lib/show-error";
import { forgetWords, useUnsentWords, wordsAt } from "@/lib/unsent-words";
import { useOpenField } from "@/lib/use-open-field";
import { cn } from "@/lib/utils";
import { talkFace } from "./bubble";

type ReplyFieldProps = {
  /** Where the words go, and are kept until they do. */
  place: string;
  /** The field's name for a screen reader; the placeholder says it to everyone else. */
  label: string;
  placeholder: string;
  /** Sends it. When it fails, the words stay in the field and a message says why. */
  onSend: (words: string) => Promise<unknown>;
  onTyping?: () => void;
  /** For a field that opened to be written in: it takes the focus, and closes once it's sent or on Esc. */
  onClose?: () => void;
  className?: string;
};

/** The viewer's face and one line to say something in. The way to send it shows up with the first letter. */
export function ReplyField({ place, label, placeholder, onSend, onTyping, onClose, className }: ReplyFieldProps) {
  const viewer = useViewer();
  const [text, setText] = useUnsentWords(place);
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const opened = onClose !== undefined;
  const { leave, question } = useDiscard(() => {
    forgetWords(place);
    onClose?.();
  });
  useOpenField(field, opened);
  if (!viewer) return null;

  const words = text.trim();

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!words || sending) return;
    setSending(true);
    try {
      await onSend(words);
      // What was typed meanwhile is still to be sent.
      const now = wordsAt(place);
      const rest = now.startsWith(text) ? now.slice(text.length).trimStart() : now;
      setText(rest);
      if (!rest) onClose?.();
    } catch (error) {
      showError(error);
    } finally {
      setSending(false);
      const at = document.activeElement;
      if (at === document.body || form.current?.contains(at)) field.current?.focus({ preventScroll: true });
    }
  }

  return (
    <form ref={form} onSubmit={send} aria-busy={sending} className={cn("flex items-center gap-2", className)}>
      <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={38} className={talkFace} />
      <div className="flex h-touch min-w-0 flex-1 rounded-full bg-wall field-line">
        <input
          ref={field}
          data-closes={opened || undefined}
          data-unsent={words !== "" || undefined}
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
          onKeyDown={(event) => {
            if (event.key === "Escape" && opened) leave(words !== "");
          }}
          className={cn(
            "min-w-0 flex-1 bg-transparent pl-4 outline-none placeholder:text-soft",
            opened && "scroll-mb-24",
          )}
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!words || sending}
          className="grid size-touch shrink-0 place-items-center rounded-full transition duration-200 ease-[cubic-bezier(.3,1.5,.5,1)] disabled:scale-50 disabled:opacity-0"
        >
          <SendIcon className="size-8 rounded-full bg-blue stroke-[2.8] p-1.5 text-on-blue" />
        </button>
      </div>
      {question}
    </form>
  );
}
