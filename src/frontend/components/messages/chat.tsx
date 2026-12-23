"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { TypingBubble } from "@/components/comments/bubble";
import { useSnug } from "@/components/comments/use-snug";
import { Empty } from "@/components/ui/empty";
import type { Conversation, CurrentUser, CursorPage, Message, Post, SharedSpark } from "@/lib/api/types";
import { useClock } from "@/lib/clock";
import { queryKeys } from "@/lib/queries/keys";
import { usePresence } from "@/lib/queries/presence";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { useTheirTyping } from "@/lib/realtime/chat";
import { firstName } from "@/lib/text";
import { chatKey } from "@/lib/unsent-chat";
import { useAboveKeyboard } from "@/lib/use-above-keyboard";
import { ChatAnnouncer } from "./chat-announcer";
import { ChatDays } from "./chat-days";
import { ChatField } from "./chat-field";
import { ChatHead } from "./chat-head";
import { ChatOutbox } from "./chat-outbox";
import { chatRoomStyle, chatWordsStyle } from "./chat-styles";
import { EarlierMessages } from "./earlier-messages";
import { NewMessages } from "./new-messages";
import { OfflineNote } from "./offline-note";
import { useChatScroll } from "./use-chat-scroll";
import { useMarkRead } from "./use-mark-read";
import { useOutbox } from "./use-outbox";

type ChatProps = { conversation: Conversation; initial: CursorPage<Message>; viewer: CurrentUser };

export function Chat({ conversation: { id, with: other }, initial, viewer }: ChatProps) {
  const { query, items: newestFirst } = usePagedList(`/conversations/${id}/messages`, queryKeys.messages(id), initial, {
    keptByRouter: true,
  });
  const messages = newestFirst.toReversed();
  const presence = usePresence([other.id])?.get(other.id);
  const typing = useTheirTyping(id, other.id);
  const chat = chatKey(viewer.id, id);
  const outbox = useOutbox({ chat, conversationId: id, viewerId: viewer.id, messages });
  const { outgoing } = outbox;

  // Nothing loaded here is kept for the next visit, which asks for what's there by then.
  const queryClient = useQueryClient();
  useEffect(() => () => queryClient.removeQueries({ queryKey: queryKeys.messages(id) }), [queryClient, id]);

  const { scroller, atEnd, toEnd, onScroll } = useChatScroll({
    oldest: messages[0]?.id,
    end: `${newestFirst[0]?.id} ${outgoing.map((item) => item.key).join()} ${typing}`,
  });
  const newestOfTheirs = newestFirst.find((message) => message.senderId === other.id);
  const unreadUpTo = newestOfTheirs?.readAt === null ? newestOfTheirs.id : null;
  useMarkRead({ conversationId: id, viewerId: viewer.id, upTo: unreadUpTo, reached: atEnd });

  const words = useRef<HTMLDivElement>(null);
  // The reader's own time zone can move a message to another day, and so to a new bubble.
  const { timeZone } = useClock();
  useSnug(words, [timeZone, ...messages.map(({ id }) => id), ...outgoing.map(({ key }) => key)].join());
  const room = useRef<HTMLElement>(null);
  useAboveKeyboard(room);

  function send(body: string, sharedPost: SharedSpark | null) {
    outbox.send(body, sharedPost);
    toEnd();
  }

  return (
    <section ref={room} aria-labelledby="chat-title" className={chatRoomStyle}>
      <ChatHead other={other} presence={presence} typing={typing} />
      <div
        ref={scroller}
        onScroll={onScroll}
        // Nothing in it may take the focus, and a keyboard still has to scroll it.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        role="group"
        aria-label="Messages"
        className="min-h-0 flex-1 [scrollbar-width:none] overflow-y-auto overscroll-contain outline-offset-[-3px] [overflow-anchor:none]"
      >
        <div ref={words} className={chatWordsStyle}>
          <EarlierMessages query={query} within={scroller} />
          <ChatDays messages={messages} other={other} settled={outgoing.length === 0} />
          <ChatOutbox
            outgoing={outgoing}
            offline={!outbox.connected}
            onSendAgain={outbox.sendAgain}
            onRemove={outbox.remove}
          />
          {typing && (
            <div className="mt-3">
              <TypingBubble from={other} />
            </div>
          )}
          {messages.length === 0 && outgoing.length === 0 && !typing && (
            <Empty line={`Say hello to ${firstName(other.displayName)}.`} className="px-0 pt-0 pb-1.5 wide:pt-0" />
          )}
        </div>
      </div>
      <ChatAnnouncer conversationId={id} other={other} />

      <div className="relative shrink-0 px-gutter pt-2.25 pb-5 shadow-[0_-1px_0_var(--line)] md:px-0 wide:px-6 wide:pt-3.5">
        {!atEnd && unreadUpTo !== null && <NewMessages onOpen={toEnd} />}
        <OfflineNote connected={outbox.connected} />
        <ChatField
          chat={chat}
          conversationId={id}
          other={other}
          username={viewer.username}
          onSend={(body) => send(body, null)}
          onShare={(post) => send("", sharedFrom(post))}
        />
      </div>
    </section>
  );
}

function sharedFrom({ id, kind, body, imageUrl, author, createdAt }: Post): SharedSpark {
  return { id, kind, body, imageUrl, author, createdAt };
}
