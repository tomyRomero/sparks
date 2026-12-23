"use client";

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Comment } from "@/lib/api/types";
import { deleteComment } from "@/lib/queries/deletes";
import { showError } from "@/lib/show-error";

type DeleteCommentProps = {
  comment: Comment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** After it's gone, for a page that was about it. */
  onDeleted?: () => void;
};

/** Asks before a comment goes, saying what goes with it. */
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
