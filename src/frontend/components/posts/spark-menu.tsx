"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Post } from "@/lib/api/types";
import { deletePost } from "@/lib/queries/deletes";
import { showError } from "@/lib/show-error";
import { ItemMenu } from "./item-menu";
import { useOpenSpark } from "./use-open-spark";

export type SparkMenuProps = {
  post: Post;
  /** Changes the words where they stand. Without it, the spark opens to be changed there. */
  onEdit?: () => void;
  /** After it's gone, for a page that was about it. */
  onDeleted?: () => void;
};

export function SparkMenu({ post, onEdit, onDeleted }: SparkMenuProps) {
  const open = useOpenSpark();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  async function remove() {
    try {
      await deletePost(queryClient, post.id);
    } catch (error) {
      showError(error);
      return;
    }
    toast.success("Spark deleted");
    onDeleted?.();
  }

  return (
    <>
      <ItemMenu
        label="Spark options"
        onEdit={onEdit ?? (() => open?.(post, { editing: true }))}
        onDelete={() => setConfirming(true)}
        className="-mr-2"
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this spark?"
        description={`${goesWithIt(post.commentCount)}This can’t be undone.`}
        confirmLabel="Delete spark"
        onConfirm={remove}
      />
    </>
  );
}

function goesWithIt(comments: number) {
  if (comments === 0) return "";
  return comments === 1 ? "Its comment goes with it. " : `Its ${comments} comments go with it. `;
}
