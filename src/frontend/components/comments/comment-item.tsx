"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { commentActionStyle, LikeButton } from "@/components/posts/like-button";
import { IntentLink } from "@/components/ui/intent-link";
import { LocalTime } from "@/components/ui/local-time";
import type { Comment } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { addReply } from "@/lib/queries/talk";
import { firstName } from "@/lib/text";
import { isWritten, places } from "@/lib/unsent-words";
import { cn } from "@/lib/utils";
import { Answers } from "./answers";
import { Bubble } from "./bubble";
import { EditAndDelete, EditComment } from "./delete-comment";
import { ReplyField } from "./reply-field";
import { useFitBubbles } from "./use-fit-bubbles";

type CommentItemProps = {
  comment: Comment;
  authorId?: number;
  /** A reply to another comment. The replies to it are on its own page. */
  answer?: boolean;
  arriving?: boolean;
};

export function CommentItem({ comment, authorId, answer = false, arriving = false }: CommentItemProps) {
  const { id, author, body, createdAt, editedAt, replyCount } = comment;
  const viewer = useViewer();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(() => isWritten(places.commentEdit(comment)));
  const [replying, setReplying] = useState(() => isWritten(places.reply(comment)));
  const [answered, setAnswered] = useState(false);
  const mine = viewer?.id === author.id;

  const row = useRef<HTMLDivElement>(null);
  useFitBubbles(row, `${editing} ${body}`);
  // Scrolls to your own new comment, never to someone else's.
  const [follow] = useState(arriving && mine);
  useEffect(() => {
    if (follow) row.current?.scrollIntoView({ block: "nearest" });
  }, [follow]);

  async function reply(words: string) {
    await addReply(queryClient, comment, words);
    setAnswered(true);
  }

  const actions = (
    <div
      className={cn(
        "flex flex-wrap items-center pt-px pb-0.75 text-tiny text-soft",
        mine ? "justify-end pr-1.75" : "px-3.75",
      )}
    >
      <IntentLink href={`/c/${id}`} className="mr-2 hover:text-ink">
        <LocalTime at={createdAt} format="spoken" />
        {editedAt && ", edited"}
      </IntentLink>
      <LikeButton target={{ kind: "comment", id }} liked={comment.likedByMe} count={comment.likeCount} small />
      {viewer && (
        <button
          type="button"
          // Pressing it again closes the field, unless something is written there.
          onClick={() => setReplying((open) => !open || isWritten(places.reply(comment)))}
          aria-expanded={replying}
          className={commentActionStyle}
        >
          Reply
        </button>
      )}
      {mine && <EditAndDelete comment={comment} onEdit={() => setEditing(true)} />}
    </div>
  );

  return (
    <div className="grid gap-2">
      <div ref={row} className="scroll-mt-20 scroll-mb-24">
        {editing ? (
          <EditComment comment={comment} onClose={() => setEditing(false)} className="mb-3" />
        ) : (
          <Bubble from={author} mine={mine} isAuthor={author.id === authorId} arriving={arriving} under={actions}>
            {body}
          </Bubble>
        )}
      </div>
      {replying && (
        <ReplyField
          place={places.reply(comment)}
          label={`Reply to ${author.displayName}`}
          placeholder={`Reply to ${firstName(author.displayName)}`}
          onSend={reply}
          onClose={() => setReplying(false)}
          className={cn(!answer && "ml-10.5")}
        />
      )}
      {replyCount > 0 &&
        // One you've just written shows where you wrote it, however deep that is.
        (answer && !answered ? (
          <IntentLink
            href={`/c/${id}`}
            className="flex h-10 items-center justify-self-start text-link text-soft hover:text-ink"
          >
            See {replyCount} more {replyCount === 1 ? "reply" : "replies"}
          </IntentLink>
        ) : (
          <Answers comment={comment} authorId={authorId} className={cn(!answer && "ml-10.5")} />
        ))}
    </div>
  );
}
