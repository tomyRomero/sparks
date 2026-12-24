import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Comment } from "@/lib/api/types";
import { dropCachedComments, dropCachedPost, updateCachedComment, updateCachedPosts } from "./cache";
import { queryKeys } from "./keys";

export async function deletePost(queryClient: QueryClient, id: number) {
  await api(`/posts/${id}`, { method: "DELETE" });
  dropCachedPost(queryClient, id);
  dropCachedComments(queryClient, (comment) => comment.postId === id);
  queryClient.removeQueries({ queryKey: queryKeys.post(id), type: "inactive" });
  // Its author's wall counts it.
  void queryClient.invalidateQueries({ queryKey: queryKeys.profiles });
  // Chats and activity about it load afresh when they're next opened.
  void queryClient.invalidateQueries({ queryKey: queryKeys.allMessages, refetchType: "none" });
  void queryClient.invalidateQueries({ queryKey: queryKeys.activity, refetchType: "none" });
}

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
    (post) => post.lastComments.some((last) => last.id === id),
    (post) => ({ ...post, lastComments: post.lastComments.filter((last) => last.id !== id) }),
  );
  // The replies further beneath it are gone too, wherever they were listed.
  void queryClient.invalidateQueries({ queryKey: queryKeys.comments, refetchType: "none" });
  // Only the server knows how many replies went with it.
  void queryClient.invalidateQueries({ queryKey: queryKeys.posts });
  void queryClient.invalidateQueries({ queryKey: queryKeys.activity, refetchType: "none" });
}
