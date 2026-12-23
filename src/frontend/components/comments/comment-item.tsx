"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { deedStyle, LikeButton } from "@/components/posts/like-button";
import { EditForm } from "@/components/ui/edit-form";
import { IntentLink } from "@/components/ui/intent-link";
import { LocalTime } from "@/components/ui/local-time";
import type { Comment } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { limits } from "@/lib/limits";
import { addReply, editComment } from "@/lib/queries/talk";
import { firstName } from "@/lib/text";
import { isWritten, places } from "@/lib/unsent-words";
import { cn } from "@/lib/utils";
import { Answers } from "./answers";
import { Bubble } from "./bubble";
import { DeleteComment } from "./delete-comment";
import { ReplyField } from "./reply-field";
import { useSnug } from "./use-snug";

type CommentItemProps = {
  comment: Comment;
  /** Who wrote the spark it's under, where that's known. */
  authorId?: number;
  /** An answer to another comment. It stands one step in, and what answers it is on its own page. */
  answer?: boolean;
  /** It came while the list was on screen. */
  arriving?: boolean;
};

/** What someone said, what can be done about it, and what was answered. */
export function CommentItem({ comment, authorId, answer = false, arriving = false }: CommentItemProps) {
  const { id, author, body, createdAt, editedAt, replyCount } = comment;
  const viewer = useViewer();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(() => isWritten(places.commentEdit(comment)));
  const [replying, setReplying] = useState(() => isWritten(places.reply(comment)));
  const [deleting, setDeleting] = useState(false);
  const [answered, setAnswered] = useState(false);
  const mine = viewer?.id === author.id;

  const said = useRef<HTMLDivElement>(null);
  useSnug(said, `${editing} ${body}`);
  // Your own words are worth following down to; someone else's shouldn't move what you're reading.
  const [follow] = useState(arriving && mine);
  useEffect(() => {
    if (follow) said.current?.scrollIntoView({ block: "nearest" });
  }, [follow]);

  async function reply(words: string) {
    await addReply(queryClient, comment, words);
    setAnswered(true);
  }

  const deeds = (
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
          // Pressed again it closes, unless something is written there.
          onClick={() => setReplying((open) => !open || isWritten(places.reply(comment)))}
          aria-expanded={replying}
          className={deedStyle}
        >
          Reply
        </button>
      )}
      {mine && (
        <>
          <button type="button" onClick={() => setEditing(true)} className={deedStyle}>
            Edit
          </button>
          <button type="button" onClick={() => setDeleting(true)} className={deedStyle}>
            Delete
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="grid gap-2">
      <div ref={said} className="scroll-mt-20 scroll-mb-24">
        {editing ? (
          <EditForm
            place={places.commentEdit(comment)}
            label="Edit your comment"
            words={body}
            maxLength={limits.commentBodyMax}
            onSave={(words) => editComment(queryClient, id, words)}
            onClose={() => setEditing(false)}
            className="mb-3"
          />
        ) : (
          <Bubble from={author} mine={mine} isAuthor={author.id === authorId} arriving={arriving} under={deeds}>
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
      <DeleteComment comment={comment} open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}
