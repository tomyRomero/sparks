import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Comment, CommentPreview, CursorPage, PostChange } from "@/lib/api/types";
import { changeCached, holds, updateCachedComment, updateCachedPost, updateCachedPosts } from "./cache";
import { queryKeys } from "./keys";
import { isLikeUnderway } from "./likes";

/** PostResponse.CommentsShown and CommentPreview.ExcerptLength in the API. */
const SHOWN = 3;
const previewOf = (body: string) => body.slice(0, 280);

export async function addComment(queryClient: QueryClient, postId: number, body: string): Promise<Comment> {
  const created = await api<Comment>(`/posts/${postId}/comments`, { method: "POST", json: { body } });
  countIn(queryClient, created);
  // Also kept apart, because on a long thread it belongs on a page that isn't loaded yet.
  queryClient.setQueryData<Comment[]>(queryKeys.ownComments(postId), (own = []) => [...own, created]);
  changeCached<InfiniteData<CursorPage<Comment>>>(queryClient, queryKeys.thread(postId), (thread) => {
    const last = thread.pages.at(-1);
    if (!last || thread.pages.some(({ items }) => items.some(({ id }) => id === created.id))) return thread;
    return { ...thread, pages: [...thread.pages.slice(0, -1), { ...last, items: [...last.items, created] }] };
  });
  return created;
}

export async function addReply(queryClient: QueryClient, to: Comment, body: string): Promise<Comment> {
  const created = await api<Comment>(`/comments/${to.id}/replies`, { method: "POST", json: { body } });
  countIn(queryClient, created);
  updateCachedComment(queryClient, to.id, (comment) => ({ ...comment, replyCount: comment.replyCount + 1 }));
  await queryClient.invalidateQueries({ queryKey: queryKeys.replies(to.id) });
  return created;
}

export async function editComment(queryClient: QueryClient, id: number, body: string) {
  const updated = await api<Comment>(`/comments/${id}`, { method: "PATCH", json: { body } });
  const now = { body: updated.body, editedAt: updated.editedAt };
  updateCachedComment(queryClient, id, (comment) => ({ ...comment, ...now }));
  updateCachedPosts(
    queryClient,
    (post) => post.lastComments.some((last) => last.id === id),
    (post) => ({
      ...post,
      lastComments: post.lastComments.map((last) => (last.id === id ? { ...last, body: previewOf(now.body) } : last)),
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
          lastComments: [...post.lastComments, { id, body: previewOf(body), author }].slice(-SHOWN),
        },
  );
}

/** The last version shown of each spark. */
const shown = new Map<number, number>();

/** Changes older than what's shown are ignored. */
export function applyPostChange(queryClient: QueryClient, { postId, version, ...now }: PostChange) {
  if (version < (shown.get(postId) ?? 0)) return;
  shown.set(postId, version);
  let talked = false;
  updateCachedPost(queryClient, postId, (post) => {
    talked ||= now.commentCount !== post.commentCount || !sameTalk(now.lastComments, post.lastComments);
    return isLikeUnderway(postId)
      ? { ...post, ...now, likeCount: post.likeCount, likers: post.likers }
      : { ...post, ...now };
  });
  if (talked) refreshTalk(queryClient, postId);
}

export function refreshTalk(queryClient: QueryClient, postId: number) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.thread(postId) });
  void queryClient.invalidateQueries({
    queryKey: queryKeys.comments,
    // An empty list of replies can't say which spark it's on.
    predicate: (query) =>
      query.queryKey[1] === "replies" || holds<Comment>(query, (comment) => comment.postId === postId),
  });
}

const sameTalk = (a: CommentPreview[], b: CommentPreview[]) =>
  a.length === b.length && a.every(({ id, body }, index) => id === b[index].id && body === b[index].body);
