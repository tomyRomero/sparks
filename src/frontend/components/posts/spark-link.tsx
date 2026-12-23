"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import type { Post, SharedSpark } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { prefetchPagedList } from "@/lib/queries/use-paged-list";
import { useOpenSpark } from "./use-open-spark";

type SparkLinkProps = Omit<React.ComponentProps<typeof Link>, "href" | "prefetch" | "onNavigate"> & {
  post: Post | SharedSpark;
  /** Opens it at its comments. */
  toTalk?: boolean;
};

/**
 * The way to a spark from a list: it opens over the page, and in a new tab it
 * has a page of its own. Its comments are asked for as soon as someone looks
 * like pressing it.
 */
export function SparkLink({ post, toTalk = false, ...props }: SparkLinkProps) {
  const queryClient = useQueryClient();
  const open = useOpenSpark();
  const prepare = () => {
    if ("commentCount" in post && post.commentCount === 0) return;
    void prefetchPagedList(queryClient, `/posts/${post.id}/comments`, queryKeys.thread(post.id));
  };
  return (
    <Link
      {...props}
      href={`/p/${post.id}${toTalk ? "#comments" : ""}`}
      prefetch={false}
      onNavigate={(event) => {
        if (!open) return;
        event.preventDefault();
        open(post, { toTalk });
      }}
      onPointerEnter={prepare}
      onTouchStart={prepare}
      onFocus={prepare}
    />
  );
}
