import type { QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Comment, Post } from "@/lib/api/types";
import { holds, updateCachedPost } from "./cache";
import { keepFollow } from "./follows";
import { queryKeys } from "./keys";
import { keepLike } from "./likes";

/** Fetches the comments on a spark again wherever they're shown. */
export function refreshTalk(queryClient: QueryClient, postId: number) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.thread(postId) });
  void queryClient.invalidateQueries({
    queryKey: queryKeys.comments,
    // A list of replies with none in it can't say which spark it's on.
    predicate: (query) =>
      query.queryKey[1] === "replies" || holds<Comment>(query, (comment) => comment.postId === postId),
  });
}

/** When what's shown of each spark was asked for. */
const shownFrom = new Map<number, number>();

/** Brings a spark up to date wherever it's shown, after someone did something to it. */
export async function refreshPost(queryClient: QueryClient, id: number) {
  const isShown = (post: Post) => post.id === id;
  const cached = queryClient.getQueryCache().findAll({ queryKey: queryKeys.posts });
  if (!cached.some((query) => holds<Post>(query, isShown))) return;
  const readFrom = performance.now();
  const post = await api<Post>(`/posts/${id}`).catch(() => null);
  // Two can be answered out of order.
  if (!post || readFrom < (shownFrom.get(id) ?? 0)) return;
  shownFrom.set(id, readFrom);
  updateCachedPost(queryClient, id, (shown) => keepFollow(shown, keepLike(shown, post, readFrom), readFrom));
}
