import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Comment } from "@/lib/api/types";
import { dropCachedComments, dropCachedPost, updateCachedComment, updateCachedPosts } from "./cache";
import { queryKeys } from "./keys";

/** Deletes a spark and takes it, and the comments on it, off everything that shows them. */
export async function deletePost(queryClient: QueryClient, id: number) {
  await api(`/posts/${id}`, { method: "DELETE" });
  dropCachedPost(queryClient, id);
  dropCachedComments(queryClient, (comment) => comment.postId === id);
  queryClient.removeQueries({ queryKey: queryKeys.post(id), type: "inactive" });
  void queryClient.invalidateQueries({ queryKey: queryKeys.trending });
  // Chats that shared it say it's gone, and activity about it goes, next time they're opened.
  void queryClient.invalidateQueries({ queryKey: queryKeys.allMessages, refetchType: "none" });
  void queryClient.invalidateQueries({ queryKey: queryKeys.activity, refetchType: "none" });
}

/** Deletes a comment and takes it, and the replies to it, off everything that shows them. */
export async function deleteComment(queryClient: QueryClient, { id, parentCommentId }: Comment) {
  await api(`/comments/${id}`, { method: "DELETE" });
  dropCachedComments(queryClient, (comment) => comment.id === id || comment.parentCommentId === id);
  queryClient.removeQueries({ queryKey: queryKeys.comment(id), type: "inactive" });
  if (parentCommentId !== null) {
    updateCachedComment(queryClient, parentCommentId, (parent) => ({
      ...parent,
      replyCount: Math.max(0, parent.replyCount - 1),
    }));
  }
  updateCachedPosts(
    queryClient,
    (post) => post.topComment?.id === id,
    (post) => ({ ...post, topComment: null }),
  );
  // The spark's count drops by every reply beneath it too, which only the server knows.
  void queryClient.invalidateQueries({ queryKey: queryKeys.posts });
  void queryClient.invalidateQueries({ queryKey: queryKeys.activity, refetchType: "none" });
}
