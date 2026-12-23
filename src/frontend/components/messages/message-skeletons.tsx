"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { FindField } from "@/components/ui/find-field";
import { BoltIcon, EditIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import type { Conversation, OpaquePage } from "@/lib/api/types";
import { usePresence } from "@/lib/queries/presence";
import { queryKeys } from "@/lib/queries/keys";
import { firstName } from "@/lib/text";
import { cn } from "@/lib/utils";
import { ChatHead } from "./chat-head";
import { chatRoomStyle, chatWordsStyle } from "./chat-styles";
import { inboxFindStyle, inboxHeadStyle, inboxListStyle, inboxRowStyle, inboxStyle } from "./inbox-styles";

const rows = [
  ["w-24", "w-52"],
  ["w-28", "w-40"],
  ["w-36", "w-56"],
  ["w-22", "w-32"],
  ["w-26", "w-48"],
  ["w-28", "w-36"],
];

export function InboxSkeleton() {
  return (
    <div aria-busy="true" className={inboxStyle}>
      <p role="status" className="sr-only">
        Loading conversations
      </p>
      <div className={inboxHeadStyle}>
        <p className="flex-1 text-title">Messages</p>
        <span className="-mr-2.5 grid size-control place-items-center wide:mr-0">
          <EditIcon />
        </span>
      </div>
      <div className={inboxFindStyle}>
        <FindField label="Search conversations" placeholder="Search conversations" disabled />
      </div>
      <div className={cn(inboxListStyle, "animate-appear")}>
        {rows.map(([name, line], index) => (
          <div key={index} className={inboxRowStyle}>
            <Skeleton className="size-11.5 shrink-0 rounded-full wide:size-12.5" />
            <span className="grid min-w-0 gap-2">
              <Skeleton className={cn("h-3.5", name)} />
              <Skeleton className={cn("h-3 max-w-full", line)} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const bubbles = [
  "ml-(--indent) h-10 w-52.5",
  "ml-(--indent) h-10 w-37.5",
  "ml-auto h-15.5 w-60",
  "ml-(--indent) h-30 w-59",
  "ml-auto h-10 w-45",
];

/** A conversation on its way. Whoever it's with is known, when it was opened from the list. */
export function ChatSkeleton() {
  const other = useListed(useParams<{ id: string }>().id);
  const presence = usePresence(other ? [other.id] : [])?.get(other?.id ?? 0);
  return (
    <div className={chatRoomStyle}>
      {other ? (
        <ChatHead other={other} presence={presence} />
      ) : (
        <div className="flex h-15.5 shrink-0 items-center gap-2.75 pl-14.5 shadow-[0_1px_0_var(--line)] md:pl-14 wide:h-19.5 wide:pl-6">
          <Skeleton className="size-10 rounded-full wide:size-11.5" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      )}
      <div
        className={cn(chatWordsStyle, "min-h-0 flex-1 animate-appear gap-4 overflow-hidden")}
        style={{ "--indent": "calc(var(--talk-face) + 8px)" } as React.CSSProperties}
      >
        {bubbles.map((shape, index) => (
          <Skeleton key={index} className={cn("max-w-[84%] shrink-0 rounded-bubble", shape)} />
        ))}
      </div>
      <div className="flex shrink-0 gap-2 px-gutter pt-2.25 pb-5 shadow-[0_-1px_0_var(--line)] md:px-0 wide:px-6 wide:pt-3.5">
        <span className="grid size-touch place-items-center rounded-full bg-say">
          <BoltIcon className="size-5.5" />
        </span>
        <span className="flex h-touch flex-1 items-center rounded-full pl-4 text-soft field-line">
          {other && `Message ${firstName(other.displayName)}`}
        </span>
      </div>
    </div>
  );
}

/** Who a conversation in the list is with. */
function useListed(id: string) {
  const inbox = useQueryClient().getQueryData<{ pages: OpaquePage<Conversation>[] }>(queryKeys.inbox);
  return inbox?.pages.flatMap((page) => page.items).find((conversation) => String(conversation.id) === id)?.with;
}
