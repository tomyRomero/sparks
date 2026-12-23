"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Member } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { FollowWord } from "./follow";
import { SparkMenu, type SparkMenuProps } from "./spark-menu";

/** What stands at the end of a byline: the menu of your own spark, or a follow for someone new. */
export function SparkEnd({ post, onEdit, onDeleted }: SparkMenuProps) {
  const viewer = useViewer();
  if (!viewer) return null;
  return viewer.id === post.author.id ? (
    <SparkMenu post={post} onEdit={onEdit} onDeleted={onDeleted} />
  ) : (
    <FollowAuthor username={post.author.username} />
  );
}

/** Shown for whoever the app would suggest, since a spark doesn't say whether you follow its author. */
function FollowAuthor({ username }: { username: string }) {
  const { data: strangers } = useQuery({
    queryKey: queryKeys.notFollowed,
    queryFn: () => api<Member[]>("/users/me/suggestions?limit=20"),
    staleTime: 5 * 60_000,
  });
  const author = strangers?.find((member) => member.username === username);
  return author ? <FollowWord member={author} /> : null;
}
