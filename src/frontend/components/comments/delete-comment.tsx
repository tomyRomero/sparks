"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { commentActionStyle } from "@/components/posts/like-button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditForm } from "@/components/ui/edit-form";
import type { Comment } from "@/lib/api/types";
import { limits } from "@/lib/limits";
import { deleteComment } from "@/lib/queries/deletes";
import { editComment } from "@/lib/queries/talk";
import { showError } from "@/lib/show-error";
import { places } from "@/lib/unsent-words";

/** In the line under your own comment, wherever it's listed. */
export function EditAndDelete({ comment, onEdit }: { comment: Comment; onEdit: () => void }) {
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <button type="button" onClick={onEdit} className={commentActionStyle}>
        Edit
      </button>
      <button type="button" onClick={() => setDeleting(true)} className={commentActionStyle}>
        Delete
      </button>
      <DeleteComment comment={comment} open={deleting} onOpenChange={setDeleting} />
    </>
  );
}

type EditCommentProps = { comment: Comment; onClose: () => void; className: string };

/** Stands in for the comment while it's edited. */
export function EditComment({ comment, onClose, className }: EditCommentProps) {
  const queryClient = useQueryClient();
  return (
    <EditForm
      place={places.commentEdit(comment)}
      label="Edit your comment"
      words={comment.body}
      maxLength={limits.commentBodyMax}
      onSave={(words) => editComment(queryClient, comment.id, words)}
      onClose={onClose}
      className={className}
    />
  );
}

type DeleteCommentProps = {
  comment: Comment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
};

export function DeleteComment({ comment, open, onOpenChange, onDeleted }: DeleteCommentProps) {
  const queryClient = useQueryClient();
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
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete this comment?"
      description={`${goesWithIt(comment.replyCount)}This can’t be undone.`}
      confirmLabel="Delete comment"
      onConfirm={remove}
    />
  );
}

function goesWithIt(answers: number) {
  if (answers === 0) return "";
  return answers === 1 ? "The answer under it goes with it. " : `The ${answers} answers under it go with it. `;
}
