import { actionStyle, LikeButton } from "@/components/posts/like-button";
import { CommentIcon } from "@/components/ui/icons";
import type { Comment } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { cn } from "@/lib/utils";

type CommentActionsProps = {
  comment: Comment;
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

/** The row under a comment on its own page. */
export function CommentActions({ comment, onReply, onEdit, onDelete }: CommentActionsProps) {
  const { id, author, likedByMe, likeCount, replyCount } = comment;
  const mine = useViewer()?.id === author.id;
  const wordStyle = cn(actionStyle, "text-soft hover:text-ink");
  return (
    <div className="mt-2 -ml-2.25 flex flex-wrap">
      <LikeButton target={{ kind: "comment", id }} liked={likedByMe} count={likeCount} />
      <button type="button" onClick={onReply} className={actionStyle}>
        <CommentIcon />
        <span className="sr-only">Reply, </span>
        {replyCount} <span className="sr-only">so far</span>
      </button>
      {mine && (
        <>
          <button type="button" onClick={onEdit} className={wordStyle}>
            Edit
          </button>
          <button type="button" onClick={onDelete} className={wordStyle}>
            Delete
          </button>
        </>
      )}
    </div>
  );
}
