import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Comment, Post } from "@/lib/api/types";
import { holds, updateCachedPost } from "./cache";
import { queryKeys } from "./keys";

/** Brings a spark and its comments up to date wherever they're shown, after someone did something to it. */
export async function refreshPost(queryClient: QueryClient, id: number) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.thread(id) });
  void queryClient.invalidateQueries({
    queryKey: queryKeys.comments,
    predicate: (query) => holds<Comment>(query, (comment) => comment.postId === id),
  });

  const isShown = (post: Post) => post.id === id;
  const cached = queryClient.getQueryCache().findAll({ queryKey: queryKeys.posts });
  if (!cached.some((query) => holds<Post>(query, isShown))) return;
  const post = await api<Post>(`/posts/${id}`).catch(() => null);
  if (post) updateCachedPost(queryClient, id, () => post);
}
