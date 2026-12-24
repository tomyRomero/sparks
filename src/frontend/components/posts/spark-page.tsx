"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { BackButton } from "@/components/shell/back-button";
import { api } from "@/lib/api/client";
import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { OpenSpark } from "./open-spark";
import { SparkFrame } from "./spark-frame";
import { isPlain } from "./spark-words";

type SparkPageProps = { initial: Post; comments: CursorPage<Comment> };

/** Reads from the query cache, where likes and edits show at once. The server fills it first. */
export function SparkPage({ initial, comments }: SparkPageProps) {
  const router = useRouter();
  const { data: post } = useQuery({
    queryKey: queryKeys.post(initial.id),
    queryFn: () => api<Post>(`/posts/${initial.id}`),
    initialData: initial,
  });
  return (
    <SparkFrame plain={isPlain(post)}>
      <OpenSpark
        post={post}
        comments={comments}
        onDeleted={() => router.replace("/")}
        back={
          <div className="-ml-4 md:ml-0 wide:hidden">
            <BackButton fallback="/" />
          </div>
        }
      />
    </SparkFrame>
  );
}
