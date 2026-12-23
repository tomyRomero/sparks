"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { deedStyle, LikeButton } from "@/components/posts/like-button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditForm } from "@/components/ui/edit-form";
import { IntentLink } from "@/components/ui/intent-link";
import { LocalTime } from "@/components/ui/local-time";
import { api } from "@/lib/api/client";
import type { Comment } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { limits } from "@/lib/limits";
import { updateCachedComment } from "@/lib/queries/cache";
import { deleteComment } from "@/lib/queries/deletes";
import { addReply } from "@/lib/queries/talk";
import { showError } from "@/lib/show-error";
import { firstName } from "@/lib/text";
import { cn } from "@/lib/utils";
import { Answers } from "./answers";
import { Bubble } from "./bubble";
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
  /** After it's gone, for a page that was about it. */
  onDeleted?: () => void;
};

/** What someone said, what can be done about it, and what was answered. */
export function CommentItem({ comment, authorId, answer = false, arriving = false, onDeleted }: CommentItemProps) {
  const { id, author, body, createdAt, editedAt, replyCount } = comment;
  const viewer = useViewer();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<"edit" | "reply" | "delete" | null>(null);
  const [answered, setAnswered] = useState(false);
  const mine = viewer?.id === author.id;
  const close = () => setOpen(null);

  const said = useRef<HTMLDivElement>(null);
  useSnug(said, `${open === "edit"} ${body}`);
  // Your own words are worth following down to; someone else's shouldn't move what you're reading.
  const [follow] = useState(arriving && mine);
  useEffect(() => {
    if (follow) said.current?.scrollIntoView({ block: "nearest" });
  }, [follow]);

  async function reply(words: string) {
    await addReply(queryClient, comment, words);
    setAnswered(true);
    close();
  }

  async function save(words: string) {
    const updated = await api<Comment>(`/comments/${id}`, { method: "PATCH", json: { body: words } });
    updateCachedComment(queryClient, id, () => updated);
    close();
  }

  async function remove() {
    try {
      await deleteComment(queryClient, comment);
    } catch (error) {
      showError(error);
      return;
    }
    toast.success("Comment deleted");
    onDeleted?.();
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
        <button type="button" onClick={() => setOpen("reply")} aria-expanded={open === "reply"} className={deedStyle}>
          Reply
        </button>
      )}
      {mine && (
        <>
          <button type="button" onClick={() => setOpen("edit")} className={deedStyle}>
            Edit
          </button>
          <button type="button" onClick={() => setOpen("delete")} className={deedStyle}>
            Delete
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="grid gap-2">
      <div ref={said} className="scroll-mt-20 scroll-mb-24">
        {open === "edit" ? (
          <EditForm
            label="Edit your comment"
            words={body}
            maxLength={limits.commentBodyMax}
            onSave={save}
            onCancel={close}
          />
        ) : (
          <Bubble from={author} mine={mine} isAuthor={author.id === authorId} arriving={arriving} under={deeds}>
            {body}
          </Bubble>
        )}
      </div>
      {open === "reply" && (
        <ReplyField
          label={`Reply to ${author.displayName}`}
          placeholder={`Reply to ${firstName(author.displayName)}`}
          onSend={reply}
          onClose={close}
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
      <ConfirmDialog
        open={open === "delete"}
        onOpenChange={(asking) => setOpen(asking ? "delete" : null)}
        title="Delete this comment?"
        description={`${goesWithIt(replyCount)}This can’t be undone.`}
        confirmLabel="Delete comment"
        onConfirm={remove}
      />
    </div>
  );
}

function goesWithIt(answers: number) {
  if (answers === 0) return "";
  return answers === 1 ? "The answer under it goes with it. " : `The ${answers} answers under it go with it. `;
}
