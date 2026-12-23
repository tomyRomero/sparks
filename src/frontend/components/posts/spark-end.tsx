"use client";

import { useState } from "react";
import type { Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { FollowWord } from "./follow";
import { SparkMenu, type SparkMenuProps } from "./spark-menu";

/** What stands at the end of a byline: the menu of your own spark, or a follow for someone new. */
export function SparkEnd({ post, onEdit, onDeleted }: SparkMenuProps) {
  const viewer = useViewer();
  if (!viewer) return null;
  return viewer.id === post.author.id ? (
    <SparkMenu post={post} onEdit={onEdit} onDeleted={onDeleted} />
  ) : (
    <FollowAuthor author={post.author} />
  );
}

/** Once it was there to press, it stays, so a follow can be taken back. */
function FollowAuthor({ author }: { author: Post["author"] }) {
  const [offered, setOffered] = useState(!author.followedByMe);
  if (!author.followedByMe && !offered) setOffered(true);
  return offered ? <FollowWord member={author} /> : null;
}
