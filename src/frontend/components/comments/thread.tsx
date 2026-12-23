"use client";

import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { useTypingOnPost } from "@/lib/realtime/post";
import { cn } from "@/lib/utils";
import { TypingBubble } from "./bubble";
import { CommentList } from "./comment-list";

type ThreadProps = {
  post: Post;
  /** The first page, when the server rendered it. */
  initial?: CursorPage<Comment>;
  className?: string;
};

/** Everything said under a spark, and whoever is about to say more. */
export function Thread({ post, initial, className }: ThreadProps) {
  const viewer = useViewer();
  const typing = useTypingOnPost(post.id);
  return (
    <section
      id="comments"
      aria-label="Comments"
      className={cn("grid scroll-mt-20 content-start gap-2.5 outline-none", className)}
    >
      <CommentList
        path={`/posts/${post.id}/comments`}
        queryKey={queryKeys.thread(post.id)}
        initial={initial}
        authorId={post.author.id}
        // A member has the line to write in, which says it already.
        empty={!viewer && <p className="text-link text-soft">No comments yet</p>}
      />
      {typing && <TypingBubble from={typing} />}
    </section>
  );
}
