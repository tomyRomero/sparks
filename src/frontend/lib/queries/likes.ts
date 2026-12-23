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
import { isOlderThan, isUnderway, toggle } from "./toggle";

export type LikeTarget = { kind: "post" | "comment"; id: number };

const likeKey = ({ kind, id }: LikeTarget) => `${kind} ${id} like`;

/** Whether the viewer's own like of a spark is still on its way, so its count from elsewhere is already old. */
export const isLikeUnderway = (postId: number) => isUnderway(likeKey({ kind: "post", id: postId }));

/** What was read of a spark, with the viewer's like as it's shown now if they pressed it since the read began. */
export function keepLike(shown: Post, read: Post, readFrom: number): Post {
  if (!isOlderThan(readFrom, likeKey({ kind: "post", id: read.id }))) return read;
  return { ...read, likedByMe: shown.likedByMe, likeCount: shown.likeCount, likers: shown.likers };
}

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
      // Which sparks these hold changed too; they load afresh next time they're opened.
      void queryClient.invalidateQueries({ predicate: isLikedList, refetchType: "none" });
    },
  });
}

/** A spark with the viewer's face first among its likers, or without it. */
function withLiker(post: Post, { id, username, displayName, avatarUrl }: UserSummary, liked: boolean): Post {
  const others = post.likers.filter((liker) => liker.id !== id);
  return { ...post, likers: liked ? [{ id, username, displayName, avatarUrl }, ...others] : others };
}

const isLikedList = ({ queryKey }: { queryKey: readonly unknown[] }) =>
  queryKey[0] === queryKeys.posts[0] && queryKey.at(-1) === "liked";

export type LikeControl = ReturnType<typeof useLike>;

/**
 * Liking a spark or comment, from what the cache says about it now. The like
 * is written back to the cache, so it shows everywhere the item does. Guests
 * are sent to sign in and back.
 */
export function useLike(target: LikeTarget, state: LikeState) {
  const viewer = useViewer();
  const router = useRouter();
  const queryClient = useQueryClient();
  // A like from this visit, as opposed to one the page came with, is worth a heartbeat.
  const [justLiked, setJustLiked] = useState(false);

  function set(liked: boolean) {
    if (!viewer) {
      router.push(signInHref(here()));
      return;
    }
    if (liked === state.liked) return;
    setJustLiked(liked);
    void setLiked(queryClient, target, liked, viewer);
  }

  return { state, justLiked, toggle: () => set(!state.liked), like: () => set(true) };
}
