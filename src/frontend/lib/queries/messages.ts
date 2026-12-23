import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { CursorPage, Message, MessagesReadEvent } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { sparkTitle } from "@/lib/spark-text";
import { excerpt } from "@/lib/text";
import { holdReads } from "./cache";
import { queryKeys } from "./keys";

type Said = Pick<Message, "body" | "sharedPost">;

/** A message in one line under its sender's name, for toasts and screen readers. */
export function messagePreview(message: Said, max: number): string {
  const line = message.body || sharing(message);
  return excerpt(line[0].toUpperCase() + line.slice(1), max);
}

/** A message in one line that says whose it is when that isn't plain: "You: See you there", "Mira shared a film: Low Tide". */
export function inboxPreview(message: Said, sender: string, mine: boolean, max: number): string {
  if (message.body) return excerpt(mine ? `You: ${message.body}` : message.body, max);
  return excerpt(`${mine ? "You" : sender} ${sharing(message)}`, max);
}

function sharing({ sharedPost }: Said): string {
  if (!sharedPost) return "shared a spark that was deleted";
  const { noun } = kindInfo(sharedPost.kind);
  return `shared ${/^[aeiou]/.test(noun) ? "an" : "a"} ${noun}: ${sparkTitle(sharedPost.kind, sharedPost.body)}`;
}

/** A conversation's messages as cached: pages newest first, each page newest first. */
type MessagePages = InfiniteData<CursorPage<Message>>;

/** Changes a conversation's loaded messages. Pages on their way would land without the change, so they're asked for again. */
function changeMessages(
  queryClient: QueryClient,
  conversationId: number,
  change: (data: MessagePages) => MessagePages,
) {
  const queryKey = queryKeys.messages(conversationId);
  const readAgain = holdReads(queryClient, queryKey);
  queryClient.setQueryData<MessagePages>(queryKey, (data) => data && change(data));
  readAgain();
}

/** Skips a message that's already cached; it can arrive from both the send and the hub. */
export function addCachedMessage(queryClient: QueryClient, message: Message) {
  changeMessages(queryClient, message.conversationId, (data) => {
    if (data.pages.some((page) => page.items.some((item) => item.id === message.id))) return data;
    const [newest, ...older] = data.pages;
    return { ...data, pages: [{ ...newest, items: [message, ...newest.items] }, ...older] };
  });
}

/** Marks cached messages read: those sent to `readerId`, up to and including `upToMessageId`. */
export function markCachedMessagesRead(queryClient: QueryClient, read: MessagesReadEvent) {
  changeMessages(queryClient, read.conversationId, (data) => ({
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.map((message) =>
        message.id <= read.upToMessageId && message.senderId !== read.readerId && message.readAt === null
          ? { ...message, readAt: read.readAt }
          : message,
      ),
    })),
  }));
}
