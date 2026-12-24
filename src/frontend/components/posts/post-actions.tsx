"use client";

import { useState } from "react";
import { CommentIcon, ShareIcon } from "@/components/ui/icons";
import type { Post } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { actionStyle, LikeButton } from "./like-button";
import { LikerFaces } from "./liker-faces";
import { ShareDialog } from "./share-dialog";
import { SparkLink } from "./spark-link";

type PostActionsProps = {
  post: Post;
  /** There's no object for the faces to stand on. */
  plain?: boolean;
  /** Goes to the comments when they're on the page; without it, the spark opens. */
  onTalk?: () => void;
  className?: string;
};

export function PostActions({ post, plain = false, onTalk, className }: PostActionsProps) {
  const [sharing, setSharing] = useState(false);
  const talk = (
    <>
      <CommentIcon />
      {post.commentCount} <span className="sr-only">{post.commentCount === 1 ? "comment" : "comments"}</span>
    </>
  );
  return (
    <div
      data-likes
      className={cn(
        "flex",
        plain
          ? "mt-2 items-center"
          : "items-start pl-3.5 [--actions:0.25rem] [--faces:-1.3125rem] wide:[--faces:-1.4375rem]",
        className,
      )}
    >
      <LikerFaces post={post} opens={!onTalk} className="mt-(--faces)" />
      <div className="mt-(--actions) -mr-2.25 ml-auto flex">
        <LikeButton target={{ kind: "post", id: post.id }} liked={post.likedByMe} count={post.likeCount} />
        {onTalk ? (
          <button type="button" onClick={onTalk} className={actionStyle}>
            {talk}
          </button>
        ) : (
          <SparkLink post={post} toTalk className={actionStyle}>
            {talk}
          </SparkLink>
        )}
        <button type="button" aria-label="Share" onClick={() => setSharing(true)} className={actionStyle}>
          <ShareIcon />
        </button>
      </div>
      {sharing && <ShareDialog post={post} open={sharing} onOpenChange={setSharing} />}
    </div>
  );
}
