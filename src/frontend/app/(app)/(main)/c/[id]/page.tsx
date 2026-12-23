import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { OpenComment } from "@/components/comments/open-comment";
import { PageHeader } from "@/components/shell/page-header";
import { serverGetOrNull } from "@/lib/api/server";
import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { isId } from "@/lib/ids";
import { excerpt } from "@/lib/text";

/** One fetch per request, shared by the page and its metadata. */
const getComment = cache((id: string) => (isId(id) ? serverGetOrNull<Comment>(`/api/v1/comments/${id}`) : null));

export async function generateMetadata({ params }: PageProps<"/c/[id]">): Promise<Metadata> {
  const comment = await getComment((await params).id);
  if (!comment) return { title: "Comment not found" };
  return { title: `${comment.author.displayName}: “${excerpt(comment.body, 60)}”` };
}

export default async function CommentPage({ params }: PageProps<"/c/[id]">) {
  const { id } = await params;
  const comment = await getComment(id);
  if (!comment) notFound();
  const { postId, parentCommentId } = comment;
  const [post, parent, replies] = await Promise.all([
    serverGetOrNull<Post>(`/api/v1/posts/${postId}`),
    parentCommentId === null ? null : serverGetOrNull<Comment>(`/api/v1/comments/${parentCommentId}`),
    serverGetOrNull<CursorPage<Comment>>(`/api/v1/comments/${id}/replies`),
  ]);
  // Deleted between the first answer and these.
  if (!post || !replies) notFound();

  return (
    <>
      <PageHeader title="Comment" back={`/p/${postId}`} className="wide:mb-0" />
      <OpenComment initial={comment} on={post} parent={parent} replies={replies} />
    </>
  );
}
