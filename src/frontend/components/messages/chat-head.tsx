import { Avatar } from "@/components/ui/avatar";
import { BackIcon } from "@/components/ui/icons";
import { LocalTime } from "@/components/ui/local-time";
import type { Presence, UserSummary } from "@/lib/api/types";
import Link from "next/link";

type ChatHeadProps = { other: UserSummary; presence?: Presence; typing?: boolean };

/** Who the conversation is with, and whether they're here. */
export function ChatHead({ other, presence, typing = false }: ChatHeadProps) {
  const wall = `/u/${other.username}`;
  return (
    <header className="relative z-10 flex h-15.5 shrink-0 items-center gap-2.5 pr-gutter pl-0.5 shadow-[0_1px_0_var(--line)] md:pl-0 wide:h-19.5 wide:px-6">
      <Link
        href="/messages"
        aria-label="Back to messages"
        className="grid size-control shrink-0 place-items-center rounded-full wide:hidden"
      >
        <BackIcon />
      </Link>
      <div className="flex min-w-0 flex-1 items-center gap-2.75">
        <Link href={wall} tabIndex={-1} aria-hidden className="shrink-0 rounded-full">
          <Avatar
            name={other.displayName}
            src={other.avatarUrl}
            size={[40, 46]}
            online={presence?.online}
            className="block"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 id="chat-title" className="truncate text-name">
            <Link href={wall}>{other.displayName}</Link>
          </h1>
          <p className="truncate text-small/[1.35] text-soft">
            {typing
              ? "Typing…"
              : presence?.online
                ? "Online"
                : presence?.lastSeenAt && <LocalTime at={presence.lastSeenAt} format="active" />}
          </p>
        </div>
      </div>
    </header>
  );
}
