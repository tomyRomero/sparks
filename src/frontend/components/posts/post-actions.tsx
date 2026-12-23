"use client";

import { useState } from "react";
import { CommentIcon, ShareIcon } from "@/components/ui/icons";
import type { Post } from "@/lib/api/types";
import { useLike } from "@/lib/queries/likes";
import { cn } from "@/lib/utils";
import { actionStyle, LikeToggle } from "./like-button";
import { LikerFaces } from "./liker-faces";
import { ShareDialog } from "./share-dialog";
import { SparkLink } from "./spark-link";

type PostActionsProps = {
  post: Post;
  /** There's no thing for the faces to stand on, only words above them. */
  plain?: boolean;
  /** Goes to what's said under it, where that's already on the page; otherwise the spark opens. */
  onTalk?: () => void;
  className?: string;
};

/** The row under a spark: who liked it, then what you can do about it. */
export function PostActions({ post, plain = false, onTalk, className }: PostActionsProps) {
  const like = useLike({ kind: "post", id: post.id }, { liked: post.likedByMe, likeCount: post.likeCount });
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
          : "items-start pl-3.5 [--deeds:0.25rem] [--faces:-1.3125rem] wide:[--faces:-1.4375rem]",
        className,
      )}
    >
      <LikerFaces post={post} opens={!onTalk} className="mt-(--faces)" />
      <div className={"mt-(--deeds) -mr-2.25 ml-auto flex"}>
        <LikeToggle like={like} />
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
