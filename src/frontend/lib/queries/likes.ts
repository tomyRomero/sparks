"use client";

import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import type { LikeState, Post, UserSummary } from "@/lib/api/types";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";
import { useViewer } from "@/lib/auth/viewer-provider";
import { holdReads, updateCachedComment, updateCachedPost } from "./cache";
import { queryKeys } from "./keys";
import { isUnderway, toggle } from "./toggle";

export type LikeTarget = { kind: "post" | "comment"; id: number };

const likeKey = ({ kind, id }: LikeTarget) => `${kind} ${id} like`;

/** While this is true, a count from elsewhere is already old. */
export const isLikeUnderway = (postId: number) => isUnderway(likeKey({ kind: "post", id: postId }));

export function setLiked(queryClient: QueryClient, { kind, id }: LikeTarget, on: boolean, viewer: UserSummary) {
  return toggle<LikeState>({
    key: likeKey({ kind, id }),
    on,
    holdReads: () => holdReads(queryClient, kind === "post" ? queryKeys.posts : queryKeys.comments),
    send: (liked) => api<LikeState>(`/${kind}s/${id}/like`, { method: liked ? "PUT" : "DELETE" }),
    show: (liked, answer) => {
      const update = <T extends { likedByMe: boolean; likeCount: number }>(item: T): T => ({
        ...item,
        likedByMe: liked,
        likeCount: answer?.likeCount ?? item.likeCount + Number(liked) - Number(item.likedByMe),
      });
      if (kind === "comment") return updateCachedComment(queryClient, id, update);
      updateCachedPost(queryClient, id, (post) => update(withLiker(post, viewer, liked)));
      // Lists of liked sparks load afresh when they're next opened.
      void queryClient.invalidateQueries({ predicate: isLikedList, refetchType: "none" });
    },
  });
}

function withLiker(post: Post, { id, username, displayName, avatarUrl }: UserSummary, liked: boolean): Post {
  const others = post.likers.filter((liker) => liker.id !== id);
  return { ...post, likers: liked ? [{ id, username, displayName, avatarUrl }, ...others] : others };
}

const isLikedList = ({ queryKey }: { queryKey: readonly unknown[] }) =>
  queryKey[0] === queryKeys.posts[0] && queryKey.at(-1) === "liked";

export function useLike(target: LikeTarget, liked: boolean) {
  const viewer = useViewer();
  const router = useRouter();
  const queryClient = useQueryClient();
  // Only a like from this visit gets a heartbeat.
  const [justLiked, setJustLiked] = useState(false);

  function set(next: boolean) {
    if (!viewer) {
      router.push(signInHref(here()));
      return;
    }
    if (next === liked) return;
    setJustLiked(next);
    void setLiked(queryClient, target, next, viewer);
  }

  return { justLiked, toggle: () => set(!liked), like: () => set(true) };
}
