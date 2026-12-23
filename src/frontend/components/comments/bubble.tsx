import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import type { UserSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type BubbleProps = {
  from: UserSummary;
  /** The viewer's own: on the right, in blue, with no face or name. */
  mine?: boolean;
  /** They wrote the spark it's under. */
  isAuthor?: boolean;
  /** It arrived just now. */
  arriving?: boolean;
  /** A line of small things under it: its time, a like, a reply. */
  under?: React.ReactNode;
  children: React.ReactNode;
};

/** The faces beside what's said, as large as the talk they're in says (`--talk-face`). */
export const talkFace = "size-(--talk-face) wide:size-(--talk-face)";
const FACE = 38;

/** The shape and type of what someone says; a corner and a colour make it theirs. */
export const bubbleStyle = "w-fit rounded-bubble px-3.75 pt-2.25 pb-2.5 text-bubble wrap-anywhere";

/** Something someone said. Put it in a list that calls useSnug. */
export function Bubble({ from, mine = false, isAuthor = false, arriving = false, under, children }: BubbleProps) {
  const wall = `/u/${from.username}`;
  return (
    <div
      className={cn(
        "grid max-w-[94%] gap-x-2",
        mine ? "ml-auto justify-items-end" : "grid-cols-[var(--talk-face)_minmax(0,auto)] justify-start",
        arriving && (mine ? "origin-bottom-right animate-pop" : "origin-bottom-left animate-pop"),
      )}
    >
      {!mine && (
        <IntentLink href={wall} className="self-end rounded-full" tabIndex={-1} aria-hidden>
          <Avatar name={from.displayName} src={from.avatarUrl} size={FACE} className={cn("block", talkFace)} />
        </IntentLink>
      )}
      <div
        data-snug
        className={cn(
          bubbleStyle,
          "text-balance whitespace-pre-line",
          mine ? "rounded-br-tail bg-blue text-on-blue" : "rounded-bl-tail bg-say",
        )}
      >
        {mine ? (
          <span className="sr-only">You: </span>
        ) : (
          <span className="block text-by whitespace-normal">
            <IntentLink href={wall}>{from.displayName}</IntentLink>
            {isAuthor && <span className="ml-1.5 font-medium text-soft">Author</span>}
          </span>
        )}
        {children}
      </div>
      {under && <div className="-col-end-1">{under}</div>}
    </div>
  );
}

/** Three dots where someone's words are about to be. */
export function TypingBubble({ from }: { from: UserSummary }) {
  return (
    <div className="grid origin-bottom-left animate-pop grid-cols-[var(--talk-face)_auto] justify-start gap-x-2">
      <Avatar name={from.displayName} src={from.avatarUrl} size={FACE} className={cn("self-end", talkFace)} />
      <TypingDots />
      <span className="sr-only">{from.displayName} is typing</span>
    </div>
  );
}

export function TypingDots({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("flex h-10 w-fit items-center gap-1.25 rounded-bubble rounded-bl-tail bg-say px-3.75", className)}
    >
      {[0, 160, 320].map((delay) => (
        <span
          key={delay}
          className="size-1.75 animate-dot rounded-full bg-soft"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}
