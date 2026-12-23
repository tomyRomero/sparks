import { LocalTime } from "@/components/ui/local-time";
import type { Message, UserSummary } from "@/lib/api/types";
import { groupChat } from "@/lib/chat";
import { useClock } from "@/lib/clock";
import { fullDate } from "@/lib/time";
import { ChatLine, chatRunStyle } from "./chat-line";

type ChatDaysProps = {
  /** Oldest first. */
  messages: Message[];
  other: UserSummary;
  /** Nothing is on its way after them, so the reader's last one says whether it was seen. */
  settled: boolean;
};

/** What was said, by day, and by who said it in one go. */
export function ChatDays({ messages, other, settled }: ChatDaysProps) {
  const clock = useClock();
  const lastMine = messages.findLast((message) => message.senderId !== other.id);
  return groupChat(messages, clock.timeZone).map(({ day, runs }) => (
    <section key={day} aria-labelledby={`day-${day}`}>
      <h2 id={`day-${day}`} className="pt-4.5 pb-2 text-center text-by font-semibold text-soft [&+ol]:mt-1">
        <LocalTime at={day} format="day" />
      </h2>
      {runs.map((run) => {
        const theirs = run.senderId === other.id;
        const last = run.messages.at(-1)!;
        return (
          <ol key={run.messages[0].id} aria-label={theirs ? other.displayName : "You"} className={chatRunStyle}>
            {run.messages.map((message) => (
              <ChatLine
                key={message.id}
                message={message}
                from={theirs ? other : undefined}
                last={message === last}
                title={clock.local ? fullDate(message.createdAt, clock) : undefined}
                under={
                  message === last && (
                    <>
                      <LocalTime at={message.createdAt} format="clock" />
                      {settled && message === lastMine && (message.readAt ? ", seen" : ", sent")}
                    </>
                  )
                }
              />
            ))}
          </ol>
        );
      })}
    </section>
  ));
}
