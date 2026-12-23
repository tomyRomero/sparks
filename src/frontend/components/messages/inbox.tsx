"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { ListStatus } from "@/components/ui/announce";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { FindField } from "@/components/ui/find-field";
import { EditIcon } from "@/components/ui/icons";
import { ListFooter } from "@/components/ui/list-footer";
import { LoadError } from "@/components/ui/load-error";
import type { Conversation, OpaquePage } from "@/lib/api/types";
import { useDebouncedValue } from "@/lib/forms";
import { limits } from "@/lib/limits";
import { queryKeys } from "@/lib/queries/keys";
import { usePresenceByGroup } from "@/lib/queries/presence";
import { usePagedList, useShownFor } from "@/lib/queries/use-paged-list";
import { cn } from "@/lib/utils";
import { InboxRow } from "./inbox-row";
import { inboxFindStyle, inboxHeadStyle, inboxListStyle, inboxStyle } from "./inbox-styles";
import { NewMessageDialog } from "./new-message-dialog";

export function Inbox({ initial, viewerId }: { initial: OpaquePage<Conversation>; viewerId: number }) {
  const [text, setText] = useState("");
  const q = useDebouncedValue(text.trim(), 250);
  const { query, items: conversations } = usePagedList<Conversation, string>(
    q ? `/conversations?q=${encodeURIComponent(q)}` : "/conversations",
    q ? queryKeys.inboxSearch(q) : queryKeys.inbox,
    q ? undefined : initial,
  );
  const loading = query.isPending || query.isPlaceholderData;
  const listedFor = useShownFor(q, q, loading);
  const presence = usePresenceByGroup(
    query.data?.pages.map((page) => page.items.map((conversation) => conversation.with.id)) ?? [],
  );
  const openId = useSelectedLayoutSegment();
  // With a conversation open, that's the page's subject and has its main heading.
  const Heading = openId === null ? "h1" : "h2";
  const [composing, setComposing] = useState(false);
  const none = conversations.length === 0;
  const noneYet = none && !text && !listedFor && !loading && !query.isLoadingError;
  const composer = <NewMessageDialog open={composing} onOpenChange={setComposing} />;

  if (noneYet) {
    const line = "Your conversations will be here.";
    const action = (
      <Button onClick={() => setComposing(true)} className="wide:h-13.5 wide:px-7.5">
        New message
      </Button>
    );
    return openId === null ? (
      <div data-none-yet>
        <PageHeader title="Messages" />
        <Empty line={line} action={action} className="wide:pt-2.5" />
        {composer}
      </div>
    ) : (
      <section aria-labelledby="inbox-title">
        <h2 id="inbox-title" className="flex min-h-18.5 items-center text-title">
          Messages
        </h2>
        <Empty line={line} action={action} />
        {composer}
      </section>
    );
  }

  return (
    <section aria-labelledby="inbox-title" className={inboxStyle}>
      <header className={inboxHeadStyle}>
        <Heading id="inbox-title" className="flex-1 truncate text-title">
          Messages
        </Heading>
        <button
          type="button"
          onClick={() => setComposing(true)}
          aria-label="New message"
          className="-mr-2.5 grid size-control shrink-0 place-items-center rounded-full hover:bg-say wide:mr-0"
        >
          <EditIcon />
        </button>
      </header>
      <div className={inboxFindStyle}>
        <FindField
          label="Search conversations"
          placeholder="Search conversations"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={limits.searchMax}
        />
      </div>

      <div className={inboxListStyle}>
        <ListStatus shownFor={q} query={query} noun={["conversation", "conversations"]} />
        {query.isLoadingError ? (
          <LoadError as="h2" title="Your conversations didn’t load." retry={query.refetch} />
        ) : none ? (
          <Empty line={`No conversation with “${listedFor}”.`} />
        ) : (
          <ul aria-busy={loading} className={cn("transition-opacity", loading && "opacity-50")}>
            {conversations.map((conversation) => (
              <InboxRow
                key={conversation.id}
                conversation={conversation}
                mine={conversation.lastMessage?.senderId === viewerId}
                online={presence?.get(conversation.with.id)?.online ?? false}
                open={openId === String(conversation.id)}
              />
            ))}
          </ul>
        )}
        {!loading && !query.isLoadingError && (
          <ListFooter
            hasNextPage={query.hasNextPage}
            isFetchingNextPage={query.isFetchingNextPage}
            failed={query.isFetchNextPageError}
            fetchNextPage={query.fetchNextPage}
            loadingLabel="Loading earlier conversations"
          />
        )}
      </div>
      {composer}
    </section>
  );
}
