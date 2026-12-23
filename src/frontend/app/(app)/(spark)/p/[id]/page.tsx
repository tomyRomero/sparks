import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SparkPage } from "@/components/posts/spark-page";
import { serverGetOrNull } from "@/lib/api/server";
import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { isId } from "@/lib/ids";
import { sparkPreview } from "@/lib/spark-text";

/** One fetch per request, shared by the page and its metadata. */
const getPost = cache((id: string) => (isId(id) ? serverGetOrNull<Post>(`/api/v1/posts/${id}`) : null));

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const post = await getPost((await params).id);
  if (!post) return { title: "Spark not found" };
  return {
    title: `${post.author.displayName}: “${sparkPreview(post.kind, post.body, 60)}”`,
    description: sparkPreview(post.kind, post.body, 160),
  };
}

export default async function PostPage({ params }: PageProps<"/p/[id]">) {
  const { id } = await params;
  const [post, comments] = await Promise.all([
    getPost(id),
    isId(id) ? serverGetOrNull<CursorPage<Comment>>(`/api/v1/posts/${id}/comments`) : null,
  ]);
  if (!post || !comments) notFound();

  return <SparkPage initial={post} comments={comments} />;
}
