"use client";

import { useRef } from "react";
import { hangStyle } from "@/components/objects/spark-object";
import { actionStyle, LikeButton } from "@/components/posts/like-button";
import { LikerFaces } from "@/components/posts/liker-faces";
import { SparkLink } from "@/components/posts/spark-link";
import { SparkMenu } from "@/components/posts/spark-menu";
import { SparkThing } from "@/components/posts/spark-thing";
import { CommentIcon } from "@/components/ui/icons";
import { ListFooter } from "@/components/ui/list-footer";
import { LocalTime } from "@/components/ui/local-time";
import type { CursorPage, Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { earlyPicture } from "@/lib/feed";
import { kindInfo } from "@/lib/kinds";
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
        <ListFooter query={query} loadingLabel="Loading more sparks" loading={<HungSkeleton />} />
      </div>
    </>
  );
}

function HungSpark({ post, eager }: { post: Post; eager: boolean }) {
  const article = useRef<HTMLElement>(null);
  useWatchPost(post.id, article);
  const mine = useViewer()?.id === post.author.id;
  const { label } = kindInfo(post.kind);
  const title = caption(post.kind, post.body);
  return (
    <article ref={article} aria-label={`${label} by ${post.author.displayName}`}>
      <SparkThing post={post} size="hung" eager={eager} />
      <div className="mt-3.75 flex items-start justify-between gap-2">
        <p className="flex min-w-0 items-baseline gap-2 text-base/[1.3]">
          {title && <b className="min-w-0 font-bold wrap-anywhere">{title}</b>}
          <span className="shrink-0 text-[14.5px] text-soft">
            {label}, <LocalTime at={post.createdAt} format="spoken" />
          </span>
        </p>
        {mine && (
          <div className="-my-2.75">
            <SparkMenu post={post} />
          </div>
        )}
      </div>
      <Under post={post} />
    </article>
  );
}

function Under({ post }: { post: Post }) {
  return (
    <div data-likes className="mt-0.75 flex min-h-control items-center">
      <LikerFaces post={post} opens small />
      <div className="-mr-2.25 ml-auto flex">
        <LikeButton target={{ kind: "post", id: post.id }} liked={post.likedByMe} count={post.likeCount} onWall />
        <SparkLink post={post} toTalk className={actionStyle}>
          <CommentIcon />
          {post.commentCount} <span className="sr-only">{post.commentCount === 1 ? "comment" : "comments"}</span>
        </SparkLink>
      </div>
    </div>
  );
}
