"use client";

import { useRef } from "react";
import { hangStyle } from "@/components/objects/spark-object";
import { actionStyle, LikeToggle } from "@/components/posts/like-button";
import { LikerFaces } from "@/components/posts/liker-faces";
import { SparkLink } from "@/components/posts/spark-link";
import { SparkThing } from "@/components/posts/spark-thing";
import { CommentIcon } from "@/components/ui/icons";
import { ListFooter } from "@/components/ui/list-footer";
import { LocalTime } from "@/components/ui/local-time";
import type { CursorPage, Post } from "@/lib/api/types";
import { earlyPicture } from "@/lib/feed";
import { kindInfo } from "@/lib/kinds";
import { useLike } from "@/lib/queries/likes";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { useWatchPost } from "@/lib/realtime/post";
import { caption } from "@/lib/spark-text";
import { hungStyle } from "./wall-styles";
import { HungSkeleton } from "./wall-skeletons";

type HungSparksProps = {
  initial: CursorPage<Post>;
  path: string;
  queryKey: readonly unknown[];
  empty: React.ReactNode;
};

/** A member's sparks as they hang, newest first, each as large as its kind. */
export function HungSparks({ initial, path, queryKey, empty }: HungSparksProps) {
  const { query, items } = usePagedList(path, queryKey, initial);
  if (items.length === 0) return empty;
  const early = earlyPicture(items);
  return (
    <>
      <ul className={hungStyle}>
        {items.map((post) => (
          <li key={post.id} {...hangStyle(post.kind)}>
            <HungSpark post={post} eager={post.id === early} />
          </li>
        ))}
      </ul>
      <div className="pt-12 md:px-12">
        <ListFooter
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          failed={query.isFetchNextPageError}
          fetchNextPage={query.fetchNextPage}
          loadingLabel="Loading more sparks"
          loading={<HungSkeleton />}
        />
      </div>
    </>
  );
}

function HungSpark({ post, eager }: { post: Post; eager: boolean }) {
  const article = useRef<HTMLElement>(null);
  useWatchPost(post.id, article);
  const { label } = kindInfo(post.kind);
  const title = caption(post.kind, post.body);
  return (
    <article ref={article} aria-label={`${label} by ${post.author.displayName}`}>
      <SparkThing post={post} size="hung" eager={eager} />
      <p className="mt-3.75 flex items-baseline gap-2 text-base/[1.3]">
        {title && <b className="min-w-0 font-bold wrap-anywhere">{title}</b>}
        <span className="shrink-0 text-[14.5px] text-soft">
          {label}, <LocalTime at={post.createdAt} format="spoken" />
        </span>
      </p>
      <Under post={post} />
    </article>
  );
}

/** Who liked it, and what was made of it. */
function Under({ post }: { post: Post }) {
  const like = useLike({ kind: "post", id: post.id }, { liked: post.likedByMe, likeCount: post.likeCount });
  return (
    <div data-likes className="mt-0.75 flex min-h-control items-center">
      <LikerFaces post={post} opens small />
      <div className="-mr-2.25 ml-auto flex">
        <LikeToggle like={like} onWall />
        <SparkLink post={post} toTalk className={actionStyle}>
          <CommentIcon />
          {post.commentCount} <span className="sr-only">{post.commentCount === 1 ? "comment" : "comments"}</span>
        </SparkLink>
      </div>
    </div>
  );
}
