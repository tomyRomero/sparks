import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Comment, CommentPreview, CursorPage, PostChange } from "@/lib/api/types";
import { changeCached, updateCachedComment, updateCachedPost, updateCachedPosts } from "./cache";
import { queryKeys } from "./keys";
import { isLikeUnderway } from "./likes";
import { refreshTalk } from "./refresh-post";

/** How many comments a spark shows in a list (PostResponse.CommentsShown). */
const SHOWN = 3;

/** Says something under a spark, and shows it everywhere the spark is. */
export async function addComment(queryClient: QueryClient, postId: number, body: string): Promise<Comment> {
  const created = await api<Comment>(`/posts/${postId}/comments`, { method: "POST", json: { body } });
  countIn(queryClient, created);
  // The thread reads oldest first, so on a long one the new comment belongs
  // pages beyond what's loaded. It shows at the end of those for now, and
  // `said` still has it when they're fetched again.
  queryClient.setQueryData<Comment[]>(queryKeys.said(postId), (said = []) => [...said, created]);
  changeCached<InfiniteData<CursorPage<Comment>>>(queryClient, queryKeys.thread(postId), (thread) => {
    const last = thread.pages.at(-1);
    if (!last || thread.pages.some(({ items }) => items.some(({ id }) => id === created.id))) return thread;
    return { ...thread, pages: [...thread.pages.slice(0, -1), { ...last, items: [...last.items, created] }] };
  });
  return created;
}

/** Answers a comment, and counts the answer on it and on its spark. */
export async function addReply(queryClient: QueryClient, to: Comment, body: string): Promise<Comment> {
  const created = await api<Comment>(`/comments/${to.id}/replies`, { method: "POST", json: { body } });
  countIn(queryClient, created);
  updateCachedComment(queryClient, to.id, (comment) => ({ ...comment, replyCount: comment.replyCount + 1 }));
  await queryClient.invalidateQueries({ queryKey: queryKeys.replies(to.id) });
  return created;
}

/** Changes a comment's words wherever it's shown. */
export async function editComment(queryClient: QueryClient, id: number, body: string) {
  const updated = await api<Comment>(`/comments/${id}`, { method: "PATCH", json: { body } });
  const now = { body: updated.body, editedAt: updated.editedAt };
  updateCachedComment(queryClient, id, (comment) => ({ ...comment, ...now }));
  updateCachedPosts(
    queryClient,
    (post) => post.lastComments.some((last) => last.id === id),
    (post) => ({
      ...post,
      lastComments: post.lastComments.map((last) => (last.id === id ? { ...last, body: now.body } : last)),
    }),
  );
}

/** The spark's live update may have counted it already. */
function countIn(queryClient: QueryClient, { id, postId, body, author }: Comment) {
  updateCachedPost(queryClient, postId, (post) =>
    post.lastComments.some((last) => last.id === id)
      ? post
      : {
          ...post,
          commentCount: post.commentCount + 1,
          lastComments: [...post.lastComments, { id, body, author }].slice(-SHOWN),
        },
  );
}

/** Someone liked a spark or said something under it, or took back or changed what they did. */
export function applyPostChange(queryClient: QueryClient, { postId, ...now }: PostChange) {
  let talked = false;
  updateCachedPost(queryClient, postId, (post) => {
    talked ||= now.commentCount !== post.commentCount || !sameTalk(now.lastComments, post.lastComments);
    return isLikeUnderway(postId)
      ? { ...post, ...now, likeCount: post.likeCount, likers: post.likers }
      : { ...post, ...now };
  });
  if (talked) refreshTalk(queryClient, postId);
}

const sameTalk = (a: CommentPreview[], b: CommentPreview[]) =>
  a.length === b.length && a.every(({ id, body }, index) => id === b[index].id && body === b[index].body);
