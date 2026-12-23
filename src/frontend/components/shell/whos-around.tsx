"use client";

import { ComposeLink } from "@/components/compose/compose-link";
import { Avatar } from "@/components/ui/avatar";
import { PlusIcon } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/intent-link";
import { Skeleton } from "@/components/ui/skeleton";
import type { CurrentUser, UserSummary } from "@/lib/api/types";
import { useMembersAround } from "@/lib/queries/presence";
import { useLive } from "@/lib/realtime/live";
import { WIDE, useMediaQuery } from "@/lib/use-media-query";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";

const size = [60, 44] as const;
const cellStyle =
  "grid w-17.5 shrink-0 justify-items-center gap-2 text-tiny/[1.2] font-medium wide:w-12.5 wide:shrink wide:gap-1.5";
const faceStyle = "mt-1.25";

type WhosAroundProps = {
  /** Puts the viewer first, as the way to a new spark. Only home shows the row on a phone. */
  viewer?: CurrentUser;
  className?: string;
};

/** The members here now, then whoever left last. */
export function WhosAround({ viewer, className }: WhosAroundProps) {
  // Only members are shown who's here, and only they have a live connection.
  const member = useLive() !== null;
  const wide = useMediaQuery(WIDE);
  const { data: members, isPending } = useMembersAround(member && (wide || viewer !== undefined));
  // The page can hydrate after the row is in the cache, where the server drew it waiting.
  const waiting = !useHydrated() || isPending;
  if (!member) return null;
  return (
    <nav
      aria-label="Who’s around"
      className={cn(
        "flex slide gap-2.5 px-2.75 pt-2 pb-3 md:px-0 wide:gap-0.5 wide:overflow-visible wide:p-0",
        !viewer && "max-wide:hidden",
        className,
      )}
    >
      {viewer && (
        <ComposeLink aria-label="You: new spark" className={cn(cellStyle, "wide:hidden")}>
          <Avatar
            name={viewer.displayName}
            src={viewer.avatarUrl}
            size={size}
            className={faceStyle}
            sign={
              <PlusIcon className="absolute -right-0.75 -bottom-0.75 size-6.25 rounded-full border-3 border-wall bg-blue stroke-[3.4] p-0.5 text-on-blue" />
            }
          />
          You
        </ComposeLink>
      )}
      {waiting
        ? [0, 1, 2, 3].map((index) => (
            <span key={index} aria-hidden className={cellStyle}>
              <Skeleton className={cn(faceStyle, "size-15 rounded-full wide:size-11")} />
              <Skeleton className="h-3 w-9 rounded-word" />
            </span>
          ))
        : members?.map(({ user, online }) => (
            <IntentLink
              key={user.id}
              href={`/u/${user.username}`}
              aria-label={online ? `${firstName(user)}, online` : firstName(user)}
              className={cellStyle}
            >
              <Avatar name={user.displayName} src={user.avatarUrl} size={size} online={online} className={faceStyle} />
              <span className="max-w-full truncate">{firstName(user)}</span>
            </IntentLink>
          ))}
    </nav>
  );
}

function firstName({ displayName }: UserSummary) {
  return displayName.split(" ")[0];
}
