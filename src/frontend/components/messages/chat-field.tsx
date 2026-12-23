"use client";

import { useRef, useState } from "react";
import { CharacterCount } from "@/components/ui/character-count";
import { BoltIcon, SendIcon } from "@/components/ui/icons";
import type { Post, UserSummary } from "@/lib/api/types";
import { limits } from "@/lib/limits";
import { useSignalTypingTo } from "@/lib/realtime/chat";
import { firstName } from "@/lib/text";
import { changeUnsentChat, useUnsentChat } from "@/lib/unsent-chat";
import { SparkPicker } from "./spark-picker";

type ChatFieldProps = {
  /** Where what's written is kept (chatKey). */
  chat: string;
  conversationId: number;
  other: UserSummary;
  username: string;
  onSend: (words: string) => void;
  onShare: (post: Post) => void;
};

/** The line to write in, and the bolt that shares a spark. Enter sends; on a phone it starts a new line, as phones do. */
export function ChatField({ chat, conversationId, other, username, onSend, onShare }: ChatFieldProps) {
  const { text } = useUnsentChat(chat);
  const signalTyping = useSignalTypingTo(conversationId);
  const [picking, setPicking] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const words = text.trim();
  const name = firstName(other.displayName);

  function send() {
    if (!words) return;
    onSend(words);
    changeUnsentChat(chat, () => ({ text: "" }));
    field.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex flex-col"
      >
        <CharacterCount
          length={text.length}
          max={limits.messageBodyMax}
          showFrom={limits.messageBodyMax * 0.9}
          className="-mt-1 self-end pr-4 pb-1"
        />
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setPicking(true)}
            aria-label="Share a spark"
            className="grid size-touch shrink-0 place-items-center rounded-full bg-say hover:brightness-95"
          >
            <BoltIcon className="size-5.5" />
          </button>
          <div className="flex min-h-touch min-w-0 flex-1 items-end rounded-[22px] field-line">
            <textarea
              ref={field}
              aria-label={`Message ${other.displayName}`}
              placeholder={`Message ${name}`}
              data-unsent={words !== "" || undefined}
              rows={1}
              value={text}
              maxLength={limits.messageBodyMax}
              onChange={(event) => {
                changeUnsentChat(chat, () => ({ text: event.target.value }));
                signalTyping();
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                if (window.matchMedia("(pointer: coarse)").matches) return;
                event.preventDefault();
                send();
              }}
              className="field-sizing-content max-h-35 min-w-0 flex-1 resize-none bg-transparent pt-2.25 pb-2.75 pl-4 leading-6 outline-none placeholder:truncate placeholder:text-soft"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!words}
              className="grid size-touch shrink-0 place-items-center rounded-full transition duration-200 ease-[cubic-bezier(.3,1.5,.5,1)] disabled:scale-50 disabled:opacity-0"
            >
              <SendIcon className="size-8 rounded-full bg-blue stroke-[2.8] p-1.5 text-on-blue" />
            </button>
          </div>
        </div>
      </form>
      {/* Outside the form, so nothing in the window can submit it. */}
      <SparkPicker open={picking} onOpenChange={setPicking} username={username} recipient={name} onPick={onShare} />
    </>
  );
}
