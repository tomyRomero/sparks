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
  className?: string;
};

/** The row under a spark: who liked it, then what you can do about it. */
export function PostActions({ post, plain = false, className }: PostActionsProps) {
  const like = useLike({ kind: "post", id: post.id }, { liked: post.likedByMe, likeCount: post.likeCount });
  const [sharing, setSharing] = useState(false);
  return (
    <div data-likes className={cn("flex items-start", !plain && "pl-3.5", className)}>
      <LikerFaces post={post} className={plain ? "mt-2.25" : "-mt-5.25 wide:-mt-5.75"} />
      <div className={cn("-mr-2.25 ml-auto flex", plain ? "mt-2" : "mt-1")}>
        <LikeToggle like={like} />
        <SparkLink post={post} toTalk className={actionStyle}>
          <CommentIcon />
          {post.commentCount}
          <span className="sr-only">{post.commentCount === 1 ? " comment" : " comments"}</span>
        </SparkLink>
        <button type="button" aria-label="Share" onClick={() => setSharing(true)} className={actionStyle}>
          <ShareIcon />
        </button>
      </div>
      {sharing && <ShareDialog post={post} open={sharing} onOpenChange={setSharing} />}
    </div>
  );
}
