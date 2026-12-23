import { UnreadBadge } from "@/components/shell/unread-badge";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import { LocalTime } from "@/components/ui/local-time";
import type { Conversation } from "@/lib/api/types";
import { inboxPreview } from "@/lib/queries/messages";
import { firstName } from "@/lib/text";
import { cn } from "@/lib/utils";
import { inboxRowStyle } from "./inbox-styles";

type InboxRowProps = {
  conversation: Conversation;
  /** The reader said the last thing. */
  mine: boolean;
  online: boolean;
  /** It's the one beside the list. */
  open: boolean;
};

/** Someone the reader talks with, and the last thing said. */
export function InboxRow({ conversation, mine, online, open }: InboxRowProps) {
  const { id, with: other, lastMessage: last, unreadCount, lastMessageAt } = conversation;
  // They're reading the open one.
  const unread = open ? 0 : unreadCount;
  return (
    <li>
      <IntentLink
        href={`/messages/${id}`}
        aria-current={open ? "page" : undefined}
        className={cn(inboxRowStyle, open ? "bg-say [--wall:var(--say)]" : "wide:hover:bg-room")}
      >
        <Avatar name={other.displayName} src={other.avatarUrl} size={[46, 50]} online={online} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-name">
            {other.displayName}
            {online && <span className="sr-only">, online</span>}
          </span>
          <span
            className={cn("mt-px block truncate text-label/[1.35]", unread ? "font-semibold text-ink" : "text-soft")}
          >
            {last && inboxPreview(last, firstName(other.displayName), mine, 80)}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1.25 self-start pt-1">
          <LocalTime at={lastMessageAt} format="brief" className="text-small/[1.35] text-soft" />
          <UnreadBadge count={unread} spoken className="h-5.25 min-w-5.25 leading-5.25" />
        </span>
      </IntentLink>
    </li>
  );
}
