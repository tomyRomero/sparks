import type { Outgoing } from "@/lib/unsent-chat";
import { ChatLine } from "./chat-line";

type ChatOutboxProps = {
  outgoing: Outgoing[];
  /** They go by themselves once the connection is back. */
  offline: boolean;
  onSendAgain: (item: Outgoing) => void;
  onRemove: (item: Outgoing) => void;
};

/** Messages on their way, and those that didn't get there. */
export function ChatOutbox({ outgoing, offline, onSendAgain, onRemove }: ChatOutboxProps) {
  if (outgoing.length === 0) return null;
  return (
    <ol aria-label="Messages you’re sending" data-unsent className="mt-3 grid gap-4">
      {outgoing.map((item) => (
        <ChatLine
          key={item.key}
          message={item}
          under={
            item.state === "waiting" || item.state === "sending" ? (
              "Sending…"
            ) : item.state === "unreached" && offline ? (
              "Not sent yet."
            ) : (
              <span className="-mr-3.75 flex items-center gap-3.5 text-fine">
                <span role="alert" className="text-like">
                  Not sent.
                </span>
                <button type="button" onClick={() => onSendAgain(item)} className="h-10 font-bold text-blue">
                  Try again
                </button>
                <button type="button" onClick={() => onRemove(item)} className="h-10 font-bold">
                  Remove
                </button>
              </span>
            )
          }
        />
      ))}
    </ol>
  );
}
